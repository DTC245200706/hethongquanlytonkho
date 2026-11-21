using Microsoft.EntityFrameworkCore;
using OrderEntity = Order.Domain.Entities.Order;
using Order.Domain.Entities;

namespace Order.Infrastructure.Data;

public class OrderDbContext : DbContext
{
    public OrderDbContext(DbContextOptions<OrderDbContext> options) : base(options) { }

    public DbSet<OrderEntity> Orders => Set<OrderEntity>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<OrderEntity>(e =>
        {
            e.HasKey(o => o.OrderId);
            e.Property(o => o.OrderCode).IsRequired().HasMaxLength(50);
            e.Property(o => o.CustomerName).IsRequired().HasMaxLength(200);
            e.Property(o => o.CustomerEmail).IsRequired().HasMaxLength(200);
            e.Property(o => o.TotalAmount).HasColumnType("decimal(18,2)");
            e.HasMany(o => o.Items)
             .WithOne(i => i.Order)
             .HasForeignKey(i => i.OrderId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<OrderItem>(e =>
        {
            e.HasKey(i => i.OrderItemId);
            e.Property(i => i.ProductName).IsRequired().HasMaxLength(200);
            e.Property(i => i.UnitPrice).HasColumnType("decimal(18,2)");
            e.Property(i => i.Subtotal).HasColumnType("decimal(18,2)");
        });
    }
}
