namespace Inventory.Domain.Entities;

public class InventoryReservation
{
    public Guid ReservationId { get; set; }
    public Guid ProductId { get; set; }
    public Guid OrderId { get; set; }
    public int Quantity { get; set; }
    public ReservationStatus Status { get; set; }
    public string IdempotencyKey { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public Product? Product { get; set; }
}

public enum ReservationStatus
{
    Active,
    Released,
    Committed
}
