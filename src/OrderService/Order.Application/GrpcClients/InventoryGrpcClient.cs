using Grpc.Contracts;
using Grpc.Net.Client;
using Microsoft.Extensions.Configuration;

namespace Order.Application.GrpcClients;

public class InventoryGrpcClient : IInventoryGrpcClient
{
    private readonly InventoryGrpcService.InventoryGrpcServiceClient _client;

    public InventoryGrpcClient(IConfiguration configuration)
    {
        var url = configuration["GrpcSettings:InventoryServiceUrl"]
                  ?? throw new InvalidOperationException("GrpcSettings:InventoryServiceUrl is not configured");

        var channel = GrpcChannel.ForAddress(url);
        _client = new InventoryGrpcService.InventoryGrpcServiceClient(channel);
    }

    public async Task<CheckStockResponse> CheckStockAsync(
        IEnumerable<(Guid productId, int qty)> items, CancellationToken ct = default)
    {
        var request = new CheckStockRequest();
        foreach (var (productId, qty) in items)
            request.Items.Add(new CheckStockItem { ProductId = productId.ToString(), Quantity = qty });

        return await _client.CheckStockAsync(request, cancellationToken: ct);
    }

    public async Task<ReserveStockResponse> ReserveStockAsync(
        Guid orderId, string idempotencyKey,
        IEnumerable<(Guid productId, int qty)> items, CancellationToken ct = default)
    {
        var request = new ReserveStockRequest
        {
            OrderId = orderId.ToString(),
            IdempotencyKey = idempotencyKey
        };
        foreach (var (productId, qty) in items)
            request.Items.Add(new ReserveStockItem { ProductId = productId.ToString(), Quantity = qty });

        var deadline = DateTime.UtcNow.AddSeconds(30);
        return await _client.ReserveStockAsync(request, deadline: deadline, cancellationToken: ct);
    }

    public async Task<ReleaseReservationResponse> ReleaseReservationAsync(
        string reservationId, CancellationToken ct = default)
    {
        var request = new ReleaseReservationRequest { ReservationId = reservationId };
        return await _client.ReleaseReservationAsync(request, cancellationToken: ct);
    }
}
