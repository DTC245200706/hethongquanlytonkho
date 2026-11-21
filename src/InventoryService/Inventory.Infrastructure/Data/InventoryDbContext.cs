using Inventory.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Inventory.Infrastructure.Data;

public class InventoryDbContext : DbContext
{
    public InventoryDbContext(DbContextOptions<InventoryDbContext> options) : base(options) { }

    public DbSet<Product> Products => Set<Product>();
    public DbSet<InventoryStock> InventoryStocks => Set<InventoryStock>();
    public DbSet<StockTransaction> StockTransactions => Set<StockTransaction>();
    public DbSet<InventoryReservation> InventoryReservations => Set<InventoryReservation>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Product
        modelBuilder.Entity<Product>(e =>
        {
            e.HasKey(p => p.ProductId);
            e.Property(p => p.ProductCode).IsRequired().HasMaxLength(50);
            e.Property(p => p.ProductName).IsRequired().HasMaxLength(200);
            e.Property(p => p.UnitPrice).HasColumnType("decimal(18,2)");
            e.HasIndex(p => p.ProductCode).IsUnique();
            e.HasOne(p => p.Stock)
             .WithOne(s => s.Product)
             .HasForeignKey<InventoryStock>(s => s.ProductId);
        });

        // InventoryStock
        modelBuilder.Entity<InventoryStock>(e =>
        {
            e.HasKey(s => s.StockId);
            e.HasIndex(s => s.ProductId).IsUnique();
            e.Property(s => s.LastUpdatedAt).IsConcurrencyToken();
        });

        // StockTransaction
        modelBuilder.Entity<StockTransaction>(e =>
        {
            e.HasKey(t => t.TransactionId);
            e.Property(t => t.ReferenceId).HasMaxLength(100);
            e.HasIndex(t => t.ProductId);
            e.HasIndex(t => t.CreatedAt);
        });

        // InventoryReservation
        modelBuilder.Entity<InventoryReservation>(e =>
        {
            e.HasKey(r => r.ReservationId);
            e.Property(r => r.IdempotencyKey).IsRequired().HasMaxLength(200);
            e.HasIndex(r => r.IdempotencyKey).IsUnique();
            e.HasIndex(r => new { r.ProductId, r.Status });
        });

        // Seed data
        var now = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc);

        var products = new[]
        {
            new Product { ProductId = new Guid("11111111-0000-0000-0000-000000000001"), ProductCode = "LAPTOP-001", ProductName = "Laptop Dell Inspiron 15", Description = "Laptop Dell Inspiron 15 inch", UnitPrice = 15_000_000m, CreatedAt = now, UpdatedAt = now },
            new Product { ProductId = new Guid("11111111-0000-0000-0000-000000000002"), ProductCode = "MOUSE-001",  ProductName = "Chuột không dây Logitech",   Description = "Chuột không dây Logitech",         UnitPrice = 350_000m,     CreatedAt = now, UpdatedAt = now },
            new Product { ProductId = new Guid("11111111-0000-0000-0000-000000000003"), ProductCode = "KEYBOARD-001", ProductName = "Bàn phím cơ AKKO",          Description = "Bàn phím cơ AKKO",             UnitPrice = 1_200_000m,   CreatedAt = now, UpdatedAt = now },
            new Product { ProductId = new Guid("11111111-0000-0000-0000-000000000004"), ProductCode = "MONITOR-001",  ProductName = "Màn hình LG 24\"",           Description = "Màn hình LG 24 inch",          UnitPrice = 4_500_000m,   CreatedAt = now, UpdatedAt = now },
            new Product { ProductId = new Guid("11111111-0000-0000-0000-000000000005"), ProductCode = "HEADPHONE-001",ProductName = "Tai nghe Sony WH-1000XM5",   Description = "Tai nghe Sony WH-1000XM5",     UnitPrice = 8_000_000m,   CreatedAt = now, UpdatedAt = now },
            new Product { ProductId = new Guid("11111111-0000-0000-0000-000000000006"), ProductCode = "USBHUB-001",   ProductName = "USB Hub 7 cổng",             Description = "USB Hub 7 cổng đa năng",       UnitPrice = 450_000m,     CreatedAt = now, UpdatedAt = now },
        };
        modelBuilder.Entity<Product>().HasData(products);

        var stocks = new[]
        {
            new InventoryStock { StockId = new Guid("22222222-0000-0000-0000-000000000001"), ProductId = new Guid("11111111-0000-0000-0000-000000000001"), QuantityInStock = 50,  QuantityReserved = 0, LastUpdatedAt = now },
            new InventoryStock { StockId = new Guid("22222222-0000-0000-0000-000000000002"), ProductId = new Guid("11111111-0000-0000-0000-000000000002"), QuantityInStock = 100, QuantityReserved = 0, LastUpdatedAt = now },
            new InventoryStock { StockId = new Guid("22222222-0000-0000-0000-000000000003"), ProductId = new Guid("11111111-0000-0000-0000-000000000003"), QuantityInStock = 30,  QuantityReserved = 0, LastUpdatedAt = now },
            new InventoryStock { StockId = new Guid("22222222-0000-0000-0000-000000000004"), ProductId = new Guid("11111111-0000-0000-0000-000000000004"), QuantityInStock = 20,  QuantityReserved = 0, LastUpdatedAt = now },
            new InventoryStock { StockId = new Guid("22222222-0000-0000-0000-000000000005"), ProductId = new Guid("11111111-0000-0000-0000-000000000005"), QuantityInStock = 15,  QuantityReserved = 0, LastUpdatedAt = now },
            new InventoryStock { StockId = new Guid("22222222-0000-0000-0000-000000000006"), ProductId = new Guid("11111111-0000-0000-0000-000000000006"), QuantityInStock = 80,  QuantityReserved = 0, LastUpdatedAt = now },
        };
        modelBuilder.Entity<InventoryStock>().HasData(stocks);
    }
}
