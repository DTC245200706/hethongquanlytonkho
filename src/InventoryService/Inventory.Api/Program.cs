using Inventory.Api.GrpcServices;
using Inventory.Domain.Entities;
using Inventory.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// CORS
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod());
});

// EF Core + PostgreSQL (pooled factory for gRPC + scoped for REST)
builder.Services.AddDbContextFactory<InventoryDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("InventoryDb")));

builder.Services.AddScoped(sp =>
    sp.GetRequiredService<IDbContextFactory<InventoryDbContext>>().CreateDbContext());

// gRPC
builder.Services.AddGrpc();

// OpenAPI
builder.Services.AddEndpointsApiExplorer();

var app = builder.Build();

// Ensure DB schema and seed data exist
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<InventoryDbContext>();
    await db.Database.EnsureCreatedAsync();
}

app.UseCors();

// Map gRPC service
app.MapGrpcService<InventoryGrpcServiceImpl>();

// ---------------------------------------------------------------------
// PRODUCT ENDPOINTS
// ---------------------------------------------------------------------
var handleGetProducts = async (InventoryDbContext db) =>
{
    var products = await db.Products
        .Include(p => p.Stock)
        .OrderBy(p => p.ProductCode)
        .ToListAsync();

    return Results.Ok(products.Select(p => new
    {
        p.ProductId,
        p.ProductCode,
        p.ProductName,
        p.Description,
        p.UnitPrice,
        QuantityInStock = p.Stock?.QuantityInStock ?? 0,
        QuantityReserved = p.Stock?.QuantityReserved ?? 0,
        AvailableQuantity = p.Stock?.AvailableQuantity ?? 0,
        p.CreatedAt,
        p.UpdatedAt
    }));
};

var handleGetProductById = async (Guid id, InventoryDbContext db) =>
{
    var product = await db.Products
        .Include(p => p.Stock)
        .FirstOrDefaultAsync(p => p.ProductId == id);

    if (product == null) return Results.NotFound(new { error = "Product not found" });

    return Results.Ok(new
    {
        product.ProductId,
        product.ProductCode,
        product.ProductName,
        product.Description,
        product.UnitPrice,
        QuantityInStock = product.Stock?.QuantityInStock ?? 0,
        QuantityReserved = product.Stock?.QuantityReserved ?? 0,
        AvailableQuantity = product.Stock?.AvailableQuantity ?? 0,
        product.CreatedAt,
        product.UpdatedAt
    });
};

var handleCreateProduct = async (CreateProductDto dto, InventoryDbContext db) =>
{
    if (string.IsNullOrWhiteSpace(dto.ProductCode))
        return Results.BadRequest(new { error = "ProductCode is required" });
    if (string.IsNullOrWhiteSpace(dto.ProductName))
        return Results.BadRequest(new { error = "ProductName is required" });
    if (dto.UnitPrice < 0)
        return Results.BadRequest(new { error = "UnitPrice cannot be negative" });

    var exists = await db.Products.AnyAsync(p => p.ProductCode == dto.ProductCode);
    if (exists)
        return Results.BadRequest(new { error = $"Product with code '{dto.ProductCode}' already exists" });

    var now = DateTime.UtcNow;
    var productId = Guid.NewGuid();

    var product = new Product
    {
        ProductId = productId,
        ProductCode = dto.ProductCode,
        ProductName = dto.ProductName,
        Description = dto.Description,
        UnitPrice = dto.UnitPrice,
        CreatedAt = now,
        UpdatedAt = now
    };

    var stock = new InventoryStock
    {
        StockId = Guid.NewGuid(),
        ProductId = productId,
        QuantityInStock = Math.Max(0, dto.InitialQuantity),
        QuantityReserved = 0,
        LastUpdatedAt = now
    };

    db.Products.Add(product);
    db.InventoryStocks.Add(stock);

    if (dto.InitialQuantity > 0)
    {
        db.StockTransactions.Add(new StockTransaction
        {
            TransactionId = Guid.NewGuid(),
            ProductId = productId,
            TransactionType = StockTransactionType.StockIn,
            Quantity = dto.InitialQuantity,
            Note = "Initial stock",
            CreatedAt = now
        });
    }

    await db.SaveChangesAsync();

    return Results.Created($"/products/{productId}", new
    {
        product.ProductId,
        product.ProductCode,
        product.ProductName,
        product.Description,
        product.UnitPrice,
        QuantityInStock = stock.QuantityInStock,
        QuantityReserved = stock.QuantityReserved,
        AvailableQuantity = stock.AvailableQuantity,
        product.CreatedAt,
        product.UpdatedAt
    });
};

var handleUpdateProduct = async (Guid id, UpdateProductDto dto, InventoryDbContext db) =>
{
    var product = await db.Products.Include(p => p.Stock).FirstOrDefaultAsync(p => p.ProductId == id);
    if (product == null) return Results.NotFound(new { error = "Product not found" });

    if (!string.IsNullOrWhiteSpace(dto.ProductName)) product.ProductName = dto.ProductName;
    if (dto.Description != null) product.Description = dto.Description;
    if (dto.UnitPrice >= 0) product.UnitPrice = dto.UnitPrice;
    product.UpdatedAt = DateTime.UtcNow;

    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        product.ProductId,
        product.ProductCode,
        product.ProductName,
        product.Description,
        product.UnitPrice,
        QuantityInStock = product.Stock?.QuantityInStock ?? 0,
        QuantityReserved = product.Stock?.QuantityReserved ?? 0,
        AvailableQuantity = product.Stock?.AvailableQuantity ?? 0,
        product.CreatedAt,
        product.UpdatedAt
    });
};

var handleDeleteProduct = async (Guid id, InventoryDbContext db) =>
{
    var product = await db.Products.Include(p => p.Stock).FirstOrDefaultAsync(p => p.ProductId == id);
    if (product == null) return Results.NotFound(new { error = "Product not found" });

    if (product.Stock != null) db.InventoryStocks.Remove(product.Stock);
    db.Products.Remove(product);

    await db.SaveChangesAsync();
    return Results.NoContent();
};

// Map Products
app.MapGet("/products", handleGetProducts);
app.MapGet("/api/products", handleGetProducts);

app.MapGet("/products/{id:guid}", handleGetProductById);
app.MapGet("/api/products/{id:guid}", handleGetProductById);

app.MapPost("/products", handleCreateProduct);
app.MapPost("/api/products", handleCreateProduct);

app.MapPut("/products/{id:guid}", handleUpdateProduct);
app.MapPut("/api/products/{id:guid}", handleUpdateProduct);

app.MapDelete("/products/{id:guid}", handleDeleteProduct);
app.MapDelete("/api/products/{id:guid}", handleDeleteProduct);

// ---------------------------------------------------------------------
// INVENTORY ENDPOINTS
// ---------------------------------------------------------------------
var handleGetInventory = async (InventoryDbContext db) =>
{
    var stocks = await db.InventoryStocks
        .Include(s => s.Product)
        .OrderBy(s => s.Product != null ? s.Product.ProductCode : "")
        .ToListAsync();

    return Results.Ok(stocks.Select(s => new
    {
        s.ProductId,
        ProductCode = s.Product?.ProductCode ?? "",
        ProductName = s.Product?.ProductName ?? "",
        s.QuantityInStock,
        s.QuantityReserved,
        s.AvailableQuantity,
        s.LastUpdatedAt
    }));
};

var handleGetInventoryByProductId = async (Guid productId, InventoryDbContext db) =>
{
    var stock = await db.InventoryStocks
        .Include(s => s.Product)
        .FirstOrDefaultAsync(s => s.ProductId == productId);

    if (stock == null) return Results.NotFound(new { error = "Stock not found for product" });

    return Results.Ok(new
    {
        stock.ProductId,
        ProductCode = stock.Product?.ProductCode ?? "",
        ProductName = stock.Product?.ProductName ?? "",
        stock.QuantityInStock,
        stock.QuantityReserved,
        stock.AvailableQuantity,
        stock.LastUpdatedAt
    });
};

var handleStockIn = async (Guid productId, StockInRequest request, InventoryDbContext db) =>
{
    if (request.Quantity <= 0)
        return Results.BadRequest(new { error = "Quantity must be greater than 0" });

    var stock = await db.InventoryStocks.FirstOrDefaultAsync(s => s.ProductId == productId);
    if (stock == null) return Results.NotFound(new { error = "Stock not found for product" });

    stock.StockIn(request.Quantity);

    db.StockTransactions.Add(new StockTransaction
    {
        TransactionId = Guid.NewGuid(),
        ProductId = productId,
        TransactionType = StockTransactionType.StockIn,
        Quantity = request.Quantity,
        Note = request.Note ?? "Manual Stock In",
        CreatedAt = DateTime.UtcNow
    });

    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        stock.ProductId,
        stock.QuantityInStock,
        stock.QuantityReserved,
        stock.AvailableQuantity,
        stock.LastUpdatedAt
    });
};

var handleAdjustStock = async (Guid productId, AdjustStockRequest request, InventoryDbContext db) =>
{
    if (request.NewQuantity < 0)
        return Results.BadRequest(new { error = "NewQuantity cannot be negative" });

    var stock = await db.InventoryStocks.FirstOrDefaultAsync(s => s.ProductId == productId);
    if (stock == null) return Results.NotFound(new { error = "Stock not found for product" });

    int diff = request.NewQuantity - stock.QuantityInStock;
    stock.QuantityInStock = request.NewQuantity;
    stock.LastUpdatedAt = DateTime.UtcNow;

    db.StockTransactions.Add(new StockTransaction
    {
        TransactionId = Guid.NewGuid(),
        ProductId = productId,
        TransactionType = StockTransactionType.Adjust,
        Quantity = diff,
        Note = request.Note ?? $"Adjusted from {stock.QuantityInStock - diff} to {request.NewQuantity}",
        CreatedAt = DateTime.UtcNow
    });

    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        stock.ProductId,
        stock.QuantityInStock,
        stock.QuantityReserved,
        stock.AvailableQuantity,
        stock.LastUpdatedAt
    });
};

// Map Inventory
app.MapGet("/inventory", handleGetInventory);
app.MapGet("/api/inventory", handleGetInventory);

app.MapGet("/inventory/{productId:guid}", handleGetInventoryByProductId);
app.MapGet("/api/inventory/{productId:guid}", handleGetInventoryByProductId);

app.MapPost("/inventory/{productId:guid}/stock-in", handleStockIn);
app.MapPost("/api/inventory/{productId:guid}/stock-in", handleStockIn);
app.MapPost("/api/products/{productId:guid}/stock-in", handleStockIn);

app.MapPut("/inventory/{productId:guid}/adjust", handleAdjustStock);
app.MapPut("/api/inventory/{productId:guid}/adjust", handleAdjustStock);

// Transactions
app.MapGet("/api/transactions", async (InventoryDbContext db) =>
{
    var txs = await db.StockTransactions.OrderByDescending(t => t.CreatedAt).Take(100).ToListAsync();
    return Results.Ok(txs);
});

// Health check
app.MapGet("/health", () => Results.Ok(new { status = "Healthy", service = "InventoryService" }));

app.Run();

// DTOs
record CreateProductDto(string ProductCode, string ProductName, string? Description, decimal UnitPrice, int InitialQuantity);
record UpdateProductDto(string? ProductName, string? Description, decimal UnitPrice);
record StockInRequest(int Quantity, string? Note);
record AdjustStockRequest(int NewQuantity, string? Note);
