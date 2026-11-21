using Microsoft.EntityFrameworkCore;
using Order.Application.DTOs;
using Order.Application.GrpcClients;
using Order.Application.Repositories;
using Order.Application.Services;
using Order.Infrastructure.Data;
using Order.Infrastructure.Repositories;

var builder = WebApplication.CreateBuilder(args);

// CORS
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod());
});

// EF Core + PostgreSQL
builder.Services.AddDbContext<OrderDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("OrderDb")));

// Application services
builder.Services.AddSingleton<IInventoryGrpcClient, InventoryGrpcClient>();
builder.Services.AddScoped<IOrderRepository, OrderRepository>();
builder.Services.AddScoped<IOrderService, OrderService>();

builder.Services.AddEndpointsApiExplorer();

var app = builder.Build();

// Ensure database created
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<OrderDbContext>();
    await db.Database.EnsureCreatedAsync();
}

app.UseCors();

// Handlers
var handleCreateOrder = async (CreateOrderRequest request, IOrderService orderService) =>
{
    try
    {
        var result = await orderService.CreateOrderAsync(request);
        return Results.Ok(result);
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { error = ex.Message });
    }
    catch (Exception ex)
    {
        return Results.Problem(detail: ex.Message, statusCode: 500);
    }
};

var handleGetOrders = async (IOrderService orderService) =>
{
    var orders = await orderService.GetAllOrdersAsync();
    return Results.Ok(orders);
};

var handleGetOrderById = async (Guid id, IOrderService orderService) =>
{
    var order = await orderService.GetOrderAsync(id);
    return order == null ? Results.NotFound(new { error = "Order not found" }) : Results.Ok(order);
};

var handleGetOrderItems = async (Guid id, IOrderService orderService) =>
{
    var order = await orderService.GetOrderAsync(id);
    return order == null ? Results.NotFound(new { error = "Order not found" }) : Results.Ok(order.Items);
};

// Map routes (support both /orders and /api/orders)
app.MapPost("/orders", handleCreateOrder);
app.MapPost("/api/orders", handleCreateOrder);

app.MapGet("/orders", handleGetOrders);
app.MapGet("/api/orders", handleGetOrders);

app.MapGet("/orders/{id:guid}", handleGetOrderById);
app.MapGet("/api/orders/{id:guid}", handleGetOrderById);

app.MapGet("/orders/{id:guid}/items", handleGetOrderItems);
app.MapGet("/api/orders/{id:guid}/items", handleGetOrderItems);

app.MapGet("/health", () => Results.Ok(new { status = "Healthy", service = "OrderService" }));

app.Run();
