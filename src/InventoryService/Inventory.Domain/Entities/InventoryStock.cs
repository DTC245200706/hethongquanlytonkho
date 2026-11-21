namespace Inventory.Domain.Entities;

public class InventoryStock
{
    public Guid StockId { get; set; }
    public Guid ProductId { get; set; }
    public int QuantityInStock { get; set; }
    public int QuantityReserved { get; set; }
    public int AvailableQuantity => QuantityInStock - QuantityReserved;
    public DateTime LastUpdatedAt { get; set; }
    public Product? Product { get; set; }

    public bool CanReserve(int qty) => AvailableQuantity >= qty;

    public void Reserve(int qty)
    {
        if (!CanReserve(qty))
            throw new InvalidOperationException($"Không đủ hàng. Có thể bán: {AvailableQuantity}");
        QuantityReserved += qty;
        LastUpdatedAt = DateTime.UtcNow;
    }

    public void Release(int qty)
    {
        QuantityReserved = Math.Max(0, QuantityReserved - qty);
        LastUpdatedAt = DateTime.UtcNow;
    }

    public void Commit(int qty)
    {
        QuantityInStock = Math.Max(0, QuantityInStock - qty);
        QuantityReserved = Math.Max(0, QuantityReserved - qty);
        LastUpdatedAt = DateTime.UtcNow;
    }

    public void StockIn(int qty)
    {
        QuantityInStock += qty;
        LastUpdatedAt = DateTime.UtcNow;
    }
}
