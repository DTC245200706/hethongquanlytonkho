using Grpc.Contracts;
using Grpc.Core;
using Inventory.Domain.Entities;
using Inventory.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Inventory.Api.GrpcServices;

public class InventoryGrpcServiceImpl : InventoryGrpcService.InventoryGrpcServiceBase
{
    private readonly IDbContextFactory<InventoryDbContext> _dbContextFactory;
    private readonly ILogger<InventoryGrpcServiceImpl> _logger;
    private static readonly SemaphoreSlim _reserveSemaphore = new(1, 1);

    public InventoryGrpcServiceImpl(
        IDbContextFactory<InventoryDbContext> dbContextFactory,
        ILogger<InventoryGrpcServiceImpl> logger)
    {
        _dbContextFactory = dbContextFactory;
        _logger = logger;
    }

    public override async Task<CheckStockResponse> CheckStock(
        CheckStockRequest request, ServerCallContext context)
    {
        await using var db = await _dbContextFactory.CreateDbContextAsync(context.CancellationToken);

        var response = new CheckStockResponse { AllAvailable = true };

        foreach (var item in request.Items)
        {
            if (!Guid.TryParse(item.ProductId, out var productId))
            {
                response.AllAvailable = false;
                response.Results.Add(new StockCheckResult
                {
                    ProductId = item.ProductId,
                    AvailableQuantity = 0,
                    IsAvailable = false
                });
                continue;
            }

            var stock = await db.InventoryStocks
                .FirstOrDefaultAsync(s => s.ProductId == productId, context.CancellationToken);

            var available = stock?.AvailableQuantity ?? 0;
            var isAvailable = available >= item.Quantity;

            if (!isAvailable) response.AllAvailable = false;

            response.Results.Add(new StockCheckResult
            {
                ProductId = item.ProductId,
                AvailableQuantity = available,
                IsAvailable = isAvailable
            });
        }

        return response;
    }

    public override async Task<ReserveStockResponse> ReserveStock(
        ReserveStockRequest request, ServerCallContext context)
    {
        if (!Guid.TryParse(request.OrderId, out var orderId))
            throw new RpcException(new Status(StatusCode.InvalidArgument, "Invalid OrderId"));

        await _reserveSemaphore.WaitAsync(context.CancellationToken);
        try
        {
            await using var db = await _dbContextFactory.CreateDbContextAsync(context.CancellationToken);
            await using var tx = await db.Database.BeginTransactionAsync(context.CancellationToken);

            // Idempotency check: if we already have active reservations for this key, return success
            var existing = await db.InventoryReservations
                .Where(r => r.IdempotencyKey == request.IdempotencyKey && r.Status == ReservationStatus.Active)
                .ToListAsync(context.CancellationToken);

            if (existing.Count > 0)
            {
                _logger.LogInformation("Idempotent reserve for key {Key}", request.IdempotencyKey);
                var existingReservationId = existing.First().ReservationId.ToString();
                var existingResponse = new ReserveStockResponse
                {
                    Success = true,
                    ReservationId = existingReservationId,
                    Message = "Already reserved (idempotent)"
                };
                foreach (var r in existing)
                    existingResponse.ItemResults.Add(new ReserveItemResult
                    {
                        ProductId = r.ProductId.ToString(),
                        Success = true,
                        AvailableQuantity = 0
                    });
                return existingResponse;
            }

            // Check all items first
            var productIds = request.Items
                .Select(i => Guid.TryParse(i.ProductId, out var g) ? g : Guid.Empty)
                .Where(g => g != Guid.Empty)
                .ToList();

            var stocks = await db.InventoryStocks
                .Where(s => productIds.Contains(s.ProductId))
                .ToListAsync(context.CancellationToken);

            var response = new ReserveStockResponse();
            bool allOk = true;

            foreach (var item in request.Items)
            {
                if (!Guid.TryParse(item.ProductId, out var productId))
                {
                    allOk = false;
                    response.ItemResults.Add(new ReserveItemResult { ProductId = item.ProductId, Success = false, AvailableQuantity = 0 });
                    continue;
                }

                var stock = stocks.FirstOrDefault(s => s.ProductId == productId);
                if (stock == null || !stock.CanReserve(item.Quantity))
                {
                    allOk = false;
                    response.ItemResults.Add(new ReserveItemResult
                    {
                        ProductId = item.ProductId,
                        Success = false,
                        AvailableQuantity = stock?.AvailableQuantity ?? 0
                    });
                }
                else
                {
                    response.ItemResults.Add(new ReserveItemResult
                    {
                        ProductId = item.ProductId,
                        Success = true,
                        AvailableQuantity = stock.AvailableQuantity
                    });
                }
            }

            if (!allOk)
            {
                await tx.RollbackAsync(context.CancellationToken);
                response.Success = false;
                response.Message = "Insufficient stock for one or more items";
                response.ErrorCode = "INSUFFICIENT_STOCK";
                return response;
            }

            // All ok — do the reservation
            var reservationId = Guid.NewGuid();
            var now = DateTime.UtcNow;

            foreach (var item in request.Items)
            {
                if (!Guid.TryParse(item.ProductId, out var productId)) continue;
                var stock = stocks.First(s => s.ProductId == productId);
                stock.Reserve(item.Quantity);

                db.InventoryReservations.Add(new InventoryReservation
                {
                    ReservationId = reservationId,
                    ProductId = productId,
                    OrderId = orderId,
                    Quantity = item.Quantity,
                    Status = ReservationStatus.Active,
                    IdempotencyKey = request.IdempotencyKey,
                    CreatedAt = now,
                    UpdatedAt = now
                });

                db.StockTransactions.Add(new StockTransaction
                {
                    TransactionId = Guid.NewGuid(),
                    ProductId = productId,
                    TransactionType = StockTransactionType.Reserve,
                    Quantity = item.Quantity,
                    ReferenceId = reservationId.ToString(),
                    Note = $"Reserve for order {request.OrderId}",
                    CreatedAt = now
                });
            }

            await db.SaveChangesAsync(context.CancellationToken);
            await tx.CommitAsync(context.CancellationToken);

            response.Success = true;
            response.ReservationId = reservationId.ToString();
            response.Message = "Stock reserved successfully";
            return response;
        }
        finally
        {
            _reserveSemaphore.Release();
        }
    }

    public override async Task<ReleaseReservationResponse> ReleaseReservation(
        ReleaseReservationRequest request, ServerCallContext context)
    {
        if (!Guid.TryParse(request.ReservationId, out var reservationId))
            throw new RpcException(new Status(StatusCode.InvalidArgument, "Invalid ReservationId"));

        await using var db = await _dbContextFactory.CreateDbContextAsync(context.CancellationToken);
        await using var tx = await db.Database.BeginTransactionAsync(context.CancellationToken);

        var reservations = await db.InventoryReservations
            .Where(r => r.ReservationId == reservationId && r.Status == ReservationStatus.Active)
            .ToListAsync(context.CancellationToken);

        if (reservations.Count == 0)
            return new ReleaseReservationResponse { Success = false, Message = "Reservation not found or already processed" };

        var productIds = reservations.Select(r => r.ProductId).ToList();
        var stocks = await db.InventoryStocks
            .Where(s => productIds.Contains(s.ProductId))
            .ToListAsync(context.CancellationToken);

        var now = DateTime.UtcNow;
        foreach (var reservation in reservations)
        {
            var stock = stocks.FirstOrDefault(s => s.ProductId == reservation.ProductId);
            stock?.Release(reservation.Quantity);

            reservation.Status = ReservationStatus.Released;
            reservation.UpdatedAt = now;

            db.StockTransactions.Add(new StockTransaction
            {
                TransactionId = Guid.NewGuid(),
                ProductId = reservation.ProductId,
                TransactionType = StockTransactionType.Release,
                Quantity = reservation.Quantity,
                ReferenceId = reservationId.ToString(),
                Note = "Reservation released",
                CreatedAt = now
            });
        }

        await db.SaveChangesAsync(context.CancellationToken);
        await tx.CommitAsync(context.CancellationToken);

        return new ReleaseReservationResponse { Success = true, Message = "Reservation released" };
    }

    public override async Task<CommitReservationResponse> CommitReservation(
        CommitReservationRequest request, ServerCallContext context)
    {
        if (!Guid.TryParse(request.ReservationId, out var reservationId))
            throw new RpcException(new Status(StatusCode.InvalidArgument, "Invalid ReservationId"));

        await using var db = await _dbContextFactory.CreateDbContextAsync(context.CancellationToken);
        await using var tx = await db.Database.BeginTransactionAsync(context.CancellationToken);

        var reservations = await db.InventoryReservations
            .Where(r => r.ReservationId == reservationId && r.Status == ReservationStatus.Active)
            .ToListAsync(context.CancellationToken);

        if (reservations.Count == 0)
            return new CommitReservationResponse { Success = false, Message = "Reservation not found or already processed" };

        var productIds = reservations.Select(r => r.ProductId).ToList();
        var stocks = await db.InventoryStocks
            .Where(s => productIds.Contains(s.ProductId))
            .ToListAsync(context.CancellationToken);

        var now = DateTime.UtcNow;
        foreach (var reservation in reservations)
        {
            var stock = stocks.FirstOrDefault(s => s.ProductId == reservation.ProductId);
            stock?.Commit(reservation.Quantity);

            reservation.Status = ReservationStatus.Committed;
            reservation.UpdatedAt = now;

            db.StockTransactions.Add(new StockTransaction
            {
                TransactionId = Guid.NewGuid(),
                ProductId = reservation.ProductId,
                TransactionType = StockTransactionType.Deduct,
                Quantity = reservation.Quantity,
                ReferenceId = reservationId.ToString(),
                Note = "Reservation committed (stock deducted)",
                CreatedAt = now
            });
        }

        await db.SaveChangesAsync(context.CancellationToken);
        await tx.CommitAsync(context.CancellationToken);

        return new CommitReservationResponse { Success = true, Message = "Reservation committed" };
    }

    public override async Task<GetStockResponse> GetStock(
        GetStockRequest request, ServerCallContext context)
    {
        if (!Guid.TryParse(request.ProductId, out var productId))
            throw new RpcException(new Status(StatusCode.InvalidArgument, "Invalid ProductId"));

        await using var db = await _dbContextFactory.CreateDbContextAsync(context.CancellationToken);

        var stock = await db.InventoryStocks
            .FirstOrDefaultAsync(s => s.ProductId == productId, context.CancellationToken);

        if (stock == null)
            throw new RpcException(new Status(StatusCode.NotFound, $"Stock not found for product {request.ProductId}"));

        return new GetStockResponse
        {
            ProductId = request.ProductId,
            QuantityInStock = stock.QuantityInStock,
            QuantityReserved = stock.QuantityReserved,
            AvailableQuantity = stock.AvailableQuantity
        };
    }
}
