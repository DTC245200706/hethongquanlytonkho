using Inventory.Domain.Entities;
using Xunit;

namespace InventoryService.Tests;

public class InventoryStockTests
{
    private static InventoryStock CreateStock(int inStock, int reserved = 0) => new()
    {
        StockId = Guid.NewGuid(),
        ProductId = Guid.NewGuid(),
        QuantityInStock = inStock,
        QuantityReserved = reserved,
        LastUpdatedAt = DateTime.UtcNow
    };

    [Fact]
    public void AvailableQuantity_IsInStockMinusReserved()
    {
        var stock = CreateStock(inStock: 50, reserved: 10);
        Assert.Equal(40, stock.AvailableQuantity);
    }

    [Fact]
    public void Reserve_SufficientStock_IncreasesReserved()
    {
        var stock = CreateStock(inStock: 50);
        stock.Reserve(10);
        Assert.Equal(10, stock.QuantityReserved);
        Assert.Equal(40, stock.AvailableQuantity);
    }

    [Fact]
    public void Reserve_InsufficientStock_ThrowsInvalidOperationException()
    {
        var stock = CreateStock(inStock: 5);
        Assert.Throws<InvalidOperationException>(() => stock.Reserve(10));
    }

    [Fact]
    public void Reserve_ExactAmount_Succeeds()
    {
        var stock = CreateStock(inStock: 10);
        stock.Reserve(10);
        Assert.Equal(0, stock.AvailableQuantity);
    }

    [Fact]
    public void Release_DecreasesReserved()
    {
        var stock = CreateStock(inStock: 50, reserved: 20);
        stock.Release(10);
        Assert.Equal(10, stock.QuantityReserved);
        Assert.Equal(40, stock.AvailableQuantity);
    }

    [Fact]
    public void Release_MoreThanReserved_ClampsToZero()
    {
        var stock = CreateStock(inStock: 50, reserved: 5);
        stock.Release(10); // should not go negative
        Assert.Equal(0, stock.QuantityReserved);
    }

    [Fact]
    public void Commit_DeductsStockAndReserved()
    {
        var stock = CreateStock(inStock: 50, reserved: 10);
        stock.Commit(10);
        Assert.Equal(40, stock.QuantityInStock);
        Assert.Equal(0, stock.QuantityReserved);
    }

    [Fact]
    public void Commit_MoreThanReserved_ClampsToZero()
    {
        var stock = CreateStock(inStock: 50, reserved: 5);
        stock.Commit(10);
        Assert.Equal(40, stock.QuantityInStock);
        Assert.Equal(0, stock.QuantityReserved);
    }

    [Fact]
    public void StockIn_IncreasesInStock()
    {
        var stock = CreateStock(inStock: 20);
        stock.StockIn(30);
        Assert.Equal(50, stock.QuantityInStock);
    }

    [Fact]
    public void CanReserve_ReturnsTrueWhenSufficient()
    {
        var stock = CreateStock(inStock: 10, reserved: 3);
        Assert.True(stock.CanReserve(7));
        Assert.False(stock.CanReserve(8));
    }

    [Fact]
    public void Reserve_UpdatesLastUpdatedAt()
    {
        var stock = CreateStock(inStock: 50);
        var before = DateTime.UtcNow.AddSeconds(-1);
        stock.Reserve(5);
        Assert.True(stock.LastUpdatedAt > before);
    }
}
