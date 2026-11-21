using Microsoft.EntityFrameworkCore;
using Order.Application.Repositories;
using Order.Infrastructure.Data;

namespace Order.Infrastructure.Repositories;

public class OrderRepository : IOrderRepository
{
    private readonly OrderDbContext _db;

    public OrderRepository(OrderDbContext db)
    {
        _db = db;
    }

    public async Task<Order.Domain.Entities.Order?> GetByIdAsync(Guid orderId, CancellationToken ct = default)
        => await _db.Orders.Include(o => o.Items).FirstOrDefaultAsync(o => o.OrderId == orderId, ct);

    public async Task<IEnumerable<Order.Domain.Entities.Order>> GetAllAsync(CancellationToken ct = default)
        => await _db.Orders.Include(o => o.Items).OrderByDescending(o => o.CreatedAt).ToListAsync(ct);

    public async Task AddAsync(Order.Domain.Entities.Order order, CancellationToken ct = default)
        => await _db.Orders.AddAsync(order, ct);

    public Task UpdateAsync(Order.Domain.Entities.Order order, CancellationToken ct = default)
    {
        var entry = _db.Entry(order);
        if (entry.State == EntityState.Detached)
        {
            _db.Orders.Attach(order);
            entry.State = EntityState.Modified;
        }

        foreach (var item in order.Items)
        {
            var itemEntry = _db.Entry(item);
            if (itemEntry.State == EntityState.Detached)
            {
                _db.OrderItems.Add(item);
            }
        }
        return Task.CompletedTask;
    }

    public async Task SaveChangesAsync(CancellationToken ct = default)
        => await _db.SaveChangesAsync(ct);
}
