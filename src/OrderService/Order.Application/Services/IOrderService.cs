using Order.Application.DTOs;

namespace Order.Application.Services;

public interface IOrderService
{
    Task<OrderDto> CreateOrderAsync(CreateOrderRequest request, CancellationToken ct = default);
    Task<OrderDto?> GetOrderAsync(Guid orderId, CancellationToken ct = default);
    Task<IEnumerable<OrderDto>> GetAllOrdersAsync(CancellationToken ct = default);
}
