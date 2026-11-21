using Order.Domain.Entities;

namespace Order.Application.Repositories;

public interface IOrderRepository
{
    Task<Order.Domain.Entities.Order?> GetByIdAsync(Guid orderId, CancellationToken ct = default);
    Task<IEnumerable<Order.Domain.Entities.Order>> GetAllAsync(CancellationToken ct = default);
    Task AddAsync(Order.Domain.Entities.Order order, CancellationToken ct = default);
    Task UpdateAsync(Order.Domain.Entities.Order order, CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}
