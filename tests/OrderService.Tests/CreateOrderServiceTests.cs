using Grpc.Contracts;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Order.Application.DTOs;
using Order.Application.GrpcClients;
using Order.Application.Repositories;
using OrderAppService = Order.Application.Services.OrderService;
using Order.Domain.Entities;
using Xunit;

namespace OrderService.Tests;

public class CreateOrderServiceTests
{
    private readonly Mock<IOrderRepository> _repoMock = new();
    private readonly Mock<IInventoryGrpcClient> _grpcMock = new();
    private readonly OrderAppService _service;

    public CreateOrderServiceTests()
    {
        _service = new OrderAppService(
            _repoMock.Object,
            _grpcMock.Object,
            NullLogger<OrderAppService>.Instance);
    }

    private static CreateOrderRequest ValidRequest() => new()
    {
        CustomerName = "Nguyễn Văn A",
        CustomerEmail = "a@example.com",
        Items = new List<CreateOrderItemRequest>
        {
            new() { ProductId = Guid.NewGuid(), ProductName = "Laptop", UnitPrice = 15_000_000, Quantity = 1 }
        }
    };

    [Fact]
    public async Task CreateOrder_Success_ReturnsAcceptedOrder()
    {
        var request = ValidRequest();
        var reservationId = Guid.NewGuid().ToString();

        _repoMock.Setup(r => r.AddAsync(It.IsAny<Order.Domain.Entities.Order>(), It.IsAny<CancellationToken>()))
                 .Returns(Task.CompletedTask);
        _repoMock.Setup(r => r.SaveChangesAsync(It.IsAny<CancellationToken>()))
                 .Returns(Task.CompletedTask);
        _repoMock.Setup(r => r.UpdateAsync(It.IsAny<Order.Domain.Entities.Order>(), It.IsAny<CancellationToken>()))
                 .Returns(Task.CompletedTask);

        var grpcResponse = new ReserveStockResponse
        {
            Success = true,
            ReservationId = reservationId,
            Message = "OK"
        };
        grpcResponse.ItemResults.Add(new ReserveItemResult
        {
            ProductId = request.Items[0].ProductId.ToString(),
            Success = true,
            AvailableQuantity = 50
        });

        _grpcMock.Setup(g => g.ReserveStockAsync(
                It.IsAny<Guid>(),
                It.IsAny<string>(),
                It.IsAny<IEnumerable<(Guid, int)>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(grpcResponse);

        var result = await _service.CreateOrderAsync(request);

        Assert.Equal("Accepted", result.Status);
        Assert.Equal("Nguyễn Văn A", result.CustomerName);
        Assert.Single(result.Items);
        Assert.Equal(15_000_000m, result.TotalAmount);
    }

    [Fact]
    public async Task CreateOrder_InsufficientStock_ReturnsRejectedOrder()
    {
        var request = ValidRequest();

        _repoMock.Setup(r => r.AddAsync(It.IsAny<Order.Domain.Entities.Order>(), It.IsAny<CancellationToken>()))
                 .Returns(Task.CompletedTask);
        _repoMock.Setup(r => r.SaveChangesAsync(It.IsAny<CancellationToken>()))
                 .Returns(Task.CompletedTask);
        _repoMock.Setup(r => r.UpdateAsync(It.IsAny<Order.Domain.Entities.Order>(), It.IsAny<CancellationToken>()))
                 .Returns(Task.CompletedTask);

        var grpcResponse = new ReserveStockResponse
        {
            Success = false,
            Message = "Insufficient stock",
            ErrorCode = "INSUFFICIENT_STOCK"
        };
        grpcResponse.ItemResults.Add(new ReserveItemResult
        {
            ProductId = request.Items[0].ProductId.ToString(),
            Success = false,
            AvailableQuantity = 0
        });

        _grpcMock.Setup(g => g.ReserveStockAsync(
                It.IsAny<Guid>(),
                It.IsAny<string>(),
                It.IsAny<IEnumerable<(Guid, int)>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(grpcResponse);

        var result = await _service.CreateOrderAsync(request);

        Assert.Equal("Rejected", result.Status);
        _repoMock.Verify(r => r.AddAsync(
            It.Is<Order.Domain.Entities.Order>(o => o.Status == OrderStatus.Rejected),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CreateOrder_EmptyItems_ThrowsArgumentException()
    {
        var request = new CreateOrderRequest
        {
            CustomerName = "Test",
            CustomerEmail = "test@example.com",
            Items = new List<CreateOrderItemRequest>()
        };

        await Assert.ThrowsAsync<ArgumentException>(() =>
            _service.CreateOrderAsync(request));
    }

    [Fact]
    public async Task CreateOrder_MissingCustomerName_ThrowsArgumentException()
    {
        var request = new CreateOrderRequest
        {
            CustomerName = "",
            CustomerEmail = "test@example.com",
            Items = new List<CreateOrderItemRequest>
            {
                new() { ProductId = Guid.NewGuid(), ProductName = "P", UnitPrice = 100, Quantity = 1 }
            }
        };

        await Assert.ThrowsAsync<ArgumentException>(() =>
            _service.CreateOrderAsync(request));
    }

    [Fact]
    public async Task CreateOrder_ZeroQuantity_ThrowsArgumentException()
    {
        var request = new CreateOrderRequest
        {
            CustomerName = "Test",
            CustomerEmail = "test@example.com",
            Items = new List<CreateOrderItemRequest>
            {
                new() { ProductId = Guid.NewGuid(), ProductName = "P", UnitPrice = 100, Quantity = 0 }
            }
        };

        await Assert.ThrowsAsync<ArgumentException>(() =>
            _service.CreateOrderAsync(request));
    }
}
