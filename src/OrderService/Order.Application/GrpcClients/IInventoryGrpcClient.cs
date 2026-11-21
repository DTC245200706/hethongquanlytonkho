using Grpc.Contracts;

namespace Order.Application.GrpcClients;

public interface IInventoryGrpcClient
{
    Task<CheckStockResponse> CheckStockAsync(IEnumerable<(Guid productId, int qty)> items, CancellationToken ct = default);
    Task<ReserveStockResponse> ReserveStockAsync(Guid orderId, string idempotencyKey, IEnumerable<(Guid productId, int qty)> items, CancellationToken ct = default);
    Task<ReleaseReservationResponse> ReleaseReservationAsync(string reservationId, CancellationToken ct = default);
}
