namespace Inventory.Domain.Entities;

public class StockTransaction
{
    public Guid TransactionId { get; set; }
    public Guid ProductId { get; set; }
    public StockTransactionType TransactionType { get; set; }
    public int Quantity { get; set; }
    public string? ReferenceId { get; set; }
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; }
    public Product? Product { get; set; }
}

public enum StockTransactionType
{
    StockIn,
    Reserve,
    Release,
    Deduct,
    Adjust
}
