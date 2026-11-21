using Grpc.Core;
using Microsoft.Extensions.Logging;
using Order.Application.DTOs;
using Order.Application.GrpcClients;
using Order.Application.Repositories;
using Order.Domain.Entities;

namespace Order.Application.Services;

public class OrderService : IOrderService
{
    private readonly IOrderRepository _orderRepository;
    private readonly IInventoryGrpcClient _grpcClient;
    private readonly ILogger<OrderService> _logger;

    public OrderService(
        IOrderRepository orderRepository,
        IInventoryGrpcClient grpcClient,
        ILogger<OrderService> logger)
    {
        _orderRepository = orderRepository;
        _grpcClient = grpcClient;
        _logger = logger;
    }

    public async Task<OrderDto> CreateOrderAsync(CreateOrderRequest request, CancellationToken ct = default)
    {
        // 1. Validate
        if (string.IsNullOrWhiteSpace(request.CustomerName))
            throw new ArgumentException("CustomerName is required");
        if (string.IsNullOrWhiteSpace(request.CustomerEmail))
            throw new ArgumentException("CustomerEmail is required");
        if (request.Items == null || request.Items.Count == 0)
            throw new ArgumentException("Order must have at least one item");
        if (request.Items.Any(i => i.Quantity <= 0))
            throw new ArgumentException("All item quantities must be greater than 0");

        // 2. Prepare Order and Items
        var orderId = Guid.NewGuid();
        var idempotencyKey = request.IdempotencyKey ?? Guid.NewGuid().ToString();
        var now = DateTime.UtcNow;
        var orderCode = $"ORD-{now:yyyyMMddHHmmss}-{Random.Shared.Next(1000, 9999)}";

        var orderItems = request.Items.Select(i => new OrderItem
        {
            OrderItemId = Guid.NewGuid(),
            OrderId = orderId,
            ProductId = i.ProductId,
            ProductName = i.ProductName,
            UnitPrice = i.UnitPrice,
            Quantity = i.Quantity,
            Subtotal = i.UnitPrice * i.Quantity
        }).ToList();

        decimal totalAmount = orderItems.Sum(i => i.Subtotal);

        var order = new Order.Domain.Entities.Order
        {
            OrderId = orderId,
            OrderCode = orderCode,
            CustomerName = request.CustomerName,
            CustomerEmail = request.CustomerEmail,
            Status = OrderStatus.Pending,
            IdempotencyKey = idempotencyKey,
            TotalAmount = totalAmount,
            Items = orderItems,
            CreatedAt = now,
            UpdatedAt = now
        };

        // 3. Call gRPC to reserve stock
        string? reservationId = null;
        try
        {
            var items = request.Items.Select(i => (i.ProductId, i.Quantity));
            var reserveResponse = await _grpcClient.ReserveStockAsync(orderId, idempotencyKey, items, ct);

            if (!reserveResponse.Success)
            {
                // Reservation failed — reject order
                _logger.LogWarning("Stock reservation failed for order {OrderId}: {Message}", orderId, reserveResponse.Message);
                order.Status = OrderStatus.Rejected;
                order.UpdatedAt = DateTime.UtcNow;
                await _orderRepository.AddAsync(order, ct);
                await _orderRepository.SaveChangesAsync(ct);

                return MapToDto(order);
            }

            reservationId = reserveResponse.ReservationId;
        }
        catch (RpcException ex) when (
            ex.StatusCode == StatusCode.Unavailable ||
            ex.StatusCode == StatusCode.DeadlineExceeded)
        {
            _logger.LogError(ex, "gRPC call to InventoryService failed for order {OrderId}", orderId);
            order.Status = OrderStatus.Rejected;
            order.UpdatedAt = DateTime.UtcNow;
            await _orderRepository.AddAsync(order, ct);
            await _orderRepository.SaveChangesAsync(ct);

            return MapToDto(order);
        }

        // 4. Stock reserved successfully — accept order
        order.Status = OrderStatus.Accepted;
        order.UpdatedAt = DateTime.UtcNow;

        try
        {
            await _orderRepository.AddAsync(order, ct);
            await _orderRepository.SaveChangesAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to save order {OrderId}. Rolling back reservation {ReservationId}",
                orderId, reservationId);

            if (reservationId != null)
            {
                try { await _grpcClient.ReleaseReservationAsync(reservationId, CancellationToken.None); }
                catch (Exception releaseEx) { _logger.LogError(releaseEx, "Failed to release reservation {ReservationId}", reservationId); }
            }
            throw;
        }

        // 5. Return DTO
        return MapToDto(order);
    }

    public async Task<OrderDto?> GetOrderAsync(Guid orderId, CancellationToken ct = default)
    {
        var order = await _orderRepository.GetByIdAsync(orderId, ct);
        return order == null ? null : MapToDto(order);
    }

    public async Task<IEnumerable<OrderDto>> GetAllOrdersAsync(CancellationToken ct = default)
    {
        var orders = await _orderRepository.GetAllAsync(ct);
        return orders.Select(MapToDto);
    }

    private static OrderDto MapToDto(Order.Domain.Entities.Order order) => new()
    {
        OrderId = order.OrderId,
        OrderCode = order.OrderCode,
        CustomerName = order.CustomerName,
        CustomerEmail = order.CustomerEmail,
        TotalAmount = order.TotalAmount,
        Status = order.Status.ToString(),
        CreatedAt = order.CreatedAt,
        Items = order.Items.Select(i => new OrderItemDto
        {
            OrderItemId = i.OrderItemId,
            ProductId = i.ProductId,
            ProductName = i.ProductName,
            UnitPrice = i.UnitPrice,
            Quantity = i.Quantity,
            Subtotal = i.Subtotal
        }).ToList()
    };
}
