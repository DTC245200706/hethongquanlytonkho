# MULTI-SERVICE INVENTORY MANAGEMENT SYSTEM
## HỆ THỐNG QUẢN LÝ TỒN KHO ĐA DỊCH VỤ

> **Học phần:** Phát triển ứng dụng phân tán  
> **Đề tài số 13:** Hệ thống quản lý tồn kho đa dịch vụ  
> **Nền tảng:** .NET 10 | C# | ASP.NET Core Minimal API | gRPC | EF Core | PostgreSQL | Docker & Docker Compose | React 18  

---

## 1. Giới thiệu Đề tài

Trong các hệ thống thương mại điện tử và quản lý chuỗi cung ứng hiện đại, việc quản lý kho hàng và xử lý đơn hàng là hai nghiệp vụ cốt lõi nhưng có chu kỳ thay đổi, tần suất truy cập và yêu cầu tải khác nhau. Nếu gộp chung vào một khối monolithic, khi lượng truy cập đặt hàng tăng đột biến, toàn bộ hệ thống quản lý kho cũng sẽ bị nghẽn và quá tải.

Dự án **MultiServiceInventory** được thiết kế và triển khai nhằm giải quyết bài toán trên bằng cách phân tách hệ thống thành các **Microservices** hoạt động độc lập:
- **Order Service (Dịch vụ đơn hàng)**: Quản lý vòng đời đơn hàng, xác thực khách hàng và giao tiếp liên dịch vụ.
- **Inventory Service (Dịch vụ tồn kho)**: Quản lý danh mục sản phẩm, tính toán và bảo vệ số lượng tồn kho theo thời gian thực.

Hai service giao tiếp với nhau qua giao thức **gRPC** hiệu năng cao, sở hữu cơ sở dữ liệu riêng biệt và được đóng gói hoàn chỉnh bằng **Docker**.

---

## 2. Mục tiêu Hệ thống

- **Tính độc lập (Loose Coupling)**: Order Service và Inventory Service có thể build, test, triển khai và mở rộng quy mô (scale) hoàn toàn độc lập.
- **Hiệu năng cao với gRPC**: Giao tiếp liên dịch vụ qua HTTP/2 nhị phân, giảm thiểu tối đa độ trễ so với REST API truyền thống.
- **Độc lập dữ liệu (Database-per-Service)**: Mỗi service có cơ sở dữ liệu PostgreSQL riêng, không truy cập chéo CSDL.
- **Tính nhất quán dữ liệu (Data Consistency)**: Áp dụng mô hình giữ hàng (`Reserve`) và trừ hàng (`Commit`), hỗ trợ cơ chế bù trừ (`Compensating Transaction / Release`) khi xảy ra lỗi.
- **Chống bán vượt tồn (No Over-selling)**: Sử dụng Semaphore kết hợp Database Transaction và Optimistic Concurrency Control, bảo đảm khi nhiều đơn hàng mua cùng lúc không bao giờ bán âm kho.
- **Trải nghiệm người dùng chuyên nghiệp**: Web Dashboard bằng React + Vite hiện đại, hiển thị biểu đồ, thống kê realtime và thao tác trực quan.

---

## 3. Công nghệ Sử dụng

| Thành phần | Công nghệ / Thư viện | Ghi chú |
|---|---|---|
| **Ngôn ngữ & Nền tảng** | C#, .NET 10 (10.0.403) | Phiên bản LTS/mới nhất |
| **Backend API** | ASP.NET Core Minimal API | Gọn nhẹ, hiệu năng cao |
| **Giao tiếp Client $\leftrightarrow$ Backend** | REST API qua HTTP/JSON | Chuẩn RESTful |
| **Giao tiếp Liên Service** | gRPC (HTTP/2 Protocol Buffers) | `Grpc.AspNetCore`, `Grpc.Net.Client` |
| **ORM & CSDL** | Entity Framework Core 10, PostgreSQL 16 | `Npgsql.EntityFrameworkCore.PostgreSQL` |
| **Kiểm thử tự động** | xUnit, Moq | 16 Unit Tests (100% Passed) |
| **Đóng gói & Điều phối** | Docker, Docker Compose | 5 containers giao tiếp qua Docker Network |
| **Giao diện Web Client** | React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide Icons | Phục vụ người dùng và quản trị viên |
| **Web Server Reverse Proxy** | Nginx Alpine | Phục vụ Web App trong container |

---

## 4. Kiến trúc Tổng thể

Hệ thống tuân thủ mô hình kiến trúc phân tán Microservices với các nguyên tắc:
1. Client chỉ giao tiếp với Backend qua REST API.
2. Các service backend giao tiếp nội bộ với nhau qua gRPC.
3. Không chia sẻ cơ sở dữ liệu giữa các service (Database-per-Service).
4. Phân chia Clean Architecture (Domain - Application - Infrastructure - Api) trong từng service.

---

## 5. Sơ đồ Kiến trúc Microservices

```text
                                CLIENT / WEB APP (React 18 + Nginx - Port 3000)
                                                       |
                            +--------------------------+--------------------------+
                            |                                                     |
                 REST API (HTTP:5002)                                  REST API (HTTP:5001)
                            |                                                     |
                            v                                                     v
                     ORDER SERVICE                                        INVENTORY SERVICE
              (ASP.NET Core Minimal API)                           (ASP.NET Core Minimal API + gRPC)
                            |                                                     |
                            |                       gRPC (HTTP/2)                 |
                            +---------------------------------------------------->|
                            |                                                     |
                            v                                                     v
                        ORDER DB                                             INVENTORY DB
                  (PostgreSQL - Port 5434)                              (PostgreSQL - Port 5433)
```

### Sơ đồ Luồng Tạo Đơn Hàng (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor Client as Web Client (Port 3000)
    participant OrderApi as Order Service (Port 5002)
    participant OrderDB as Order DB (Port 5434)
    participant Grpc as Inventory gRPC Server (Port 5003)
    participant InvDB as Inventory DB (Port 5433)

    Client->>OrderApi: POST /orders (Khách hàng, Mặt hàng, Số lượng)
    OrderApi->>OrderApi: Validate dữ liệu đầu vào
    OrderApi->>OrderDB: Lưu đơn hàng với trạng thái Pending
    OrderApi->>Grpc: ReserveStock (OrderId, IdempotencyKey, Items)
    
    alt Không đủ tồn kho (AvailableQuantity < Số lượng yêu cầu)
        Grpc-->>OrderApi: ReserveStockResponse (Success = false, ErrorCode = "INSUFFICIENT_STOCK")
        OrderApi->>OrderDB: Cập nhật Status = Rejected
        OrderApi-->>Client: Trả về đơn hàng Status = Rejected (Không trừ kho)
    else Đủ tồn kho
        Grpc->>InvDB: Tăng QuantityReserved, ghi Transaction "Reserve"
        Grpc-->>OrderApi: ReserveStockResponse (Success = true, ReservationId)
        OrderApi->>OrderDB: Cập nhật Status = Accepted, lưu chi tiết OrderItems
        alt Lưu Order DB gặp sự cố
            OrderApi->>Grpc: ReleaseReservation (Hoàn lại lượng hàng đã giữ)
            OrderApi-->>Client: Báo lỗi 500 (Đã bù trừ giao dịch kho an toàn)
        else Lưu thành công
            OrderApi-->>Client: Trả về đơn hàng Status = Accepted (HTTP 200 OK)
        end
    end
```

---

## 6. Vai trò của Order Service

- **Quản lý Vòng đời Đơn hàng**: Tạo đơn, lưu trữ đơn hàng và theo dõi trạng thái (`Pending`, `Accepted`, `Rejected`, `Cancelled`).
- **Xác thực Đơn hàng**: Kiểm tra thông tin khách hàng, số lượng mua hợp lệ (> 0).
- **Điều phối Giao dịch Phân tán (Orchestrator)**: Gọi gRPC sang Inventory Service để giữ kho trước khi chấp nhận đơn hàng.
- **Đảm bảo Tính Toàn vẹn (Saga Compensating Transaction)**: Tự động gửi lệnh `ReleaseReservation` nếu quá trình lưu trữ đơn hàng tại CSDL của mình gặp sự cố.
- **Cung cấp REST API**: Phục vụ client tra cứu danh sách đơn hàng, chi tiết đơn hàng và các mặt hàng trong đơn.

---

## 7. Vai trò của Inventory Service

- **Quản lý Danh mục Sản phẩm**: CRUD sản phẩm, thông tin mã, tên, mô tả, đơn giá.
- **Quản lý Tồn kho Thời gian thực**:
  - `QuantityInStock`: Số lượng hàng vật lý thực tế trong kho.
  - `QuantityReserved`: Số lượng hàng đang được giữ cho các đơn hàng.
  - `AvailableQuantity = QuantityInStock - QuantityReserved`: Số lượng thực tế có thể bán.
- **Tiếp nhận & Thực thi gRPC**: Cung cấp gRPC Server phục vụ kiểm tra, giữ hàng, hủy giữ hàng, trừ hàng vĩnh viễn và tra cứu kho.
- **Ghi vết Biến động Kho (Audit Trail)**: Mọi thao tác nhập hàng, giữ hàng, hoàn hàng, điều chỉnh kho đều được ghi nhận vào bảng `StockTransactions`.
- **Cung cấp REST API Quản trị**: Nhập hàng (`Stock In`), điều chỉnh kho (`Adjust Stock`), tra cứu kho.

---

## 8. Cách Giao tiếp gRPC

- **File Protocol Buffer**: `src/Shared/Grpc.Contracts/Protos/inventory.proto` được dùng chung giữa cả hai dự án.
- **Kênh truyền dẫn (Channel)**: Sử dụng HTTP/2 cleartext (không TLS) tối ưu cho mạng nội bộ giữa các container trong Docker Network:
  - Địa chỉ đích: `http://inventory-service:5003`
- **Thời gian chờ (Timeout/Deadline)**: 30 giây cho mỗi request.
- **Cơ chế Idempotent**: Mỗi yêu cầu giữ kho kèm theo `IdempotencyKey`. Nếu mạng bị ngắt và Order Service retry, Inventory Service không trừ kho lần hai.

---

## 9. Thiết kế Database

### 9.1. Inventory Database (`inventory_db`)
- `Products`: Lưu thông tin sản phẩm (`ProductId`, `ProductCode`, `ProductName`, `UnitPrice`...).
- `InventoryStocks`: Lưu thông tin kho (`StockId`, `ProductId`, `QuantityInStock`, `QuantityReserved`, `LastUpdatedAt`).
- `StockTransactions`: Lịch sử biến động kho (`TransactionId`, `ProductId`, `TransactionType`, `Quantity`, `Note`...).
- `InventoryReservations`: Thông tin các đợt giữ hàng (`ReservationId`, `ProductId`, `OrderId`, `Quantity`, `Status`, `IdempotencyKey`...).

### 9.2. Order Database (`order_db`)
- `Orders`: Lưu đơn hàng tổng quát (`OrderId`, `OrderCode`, `CustomerName`, `CustomerEmail`, `TotalAmount`, `Status`...).
- `OrderItems`: Chi tiết từng mặt hàng trong đơn (`OrderItemId`, `OrderId`, `ProductId`, `ProductName`, `UnitPrice`, `Quantity`, `Subtotal`).

*Chi tiết thiết kế bảng và chỉ mục xem tại [docs/database-design.md](docs/database-design.md).*

---

## 10. Danh sách REST API

### Order API (Port 5002)
| Phương thức | Đường dẫn | Chức năng |
|---|---|---|
| `POST` | `/orders` hoặc `/api/orders` | Tạo đơn hàng mới (xác thực và gọi gRPC giữ kho) |
| `GET` | `/orders` hoặc `/api/orders` | Lấy danh sách toàn bộ đơn hàng |
| `GET` | `/orders/{id}` hoặc `/api/orders/{id}` | Lấy thông tin chi tiết một đơn hàng |
| `GET` | `/orders/{id}/items` hoặc `/api/orders/{id}/items` | Lấy danh sách sản phẩm trong đơn hàng |
| `GET` | `/health` | Kiểm tra tình trạng hoạt động (Health Check) |

### Inventory API (Port 5001)
| Phương thức | Đường dẫn | Chức năng |
|---|---|---|
| `GET` | `/products` hoặc `/api/products` | Lấy danh sách sản phẩm và tồn kho |
| `GET` | `/products/{id}` hoặc `/api/products/{id}` | Lấy chi tiết một sản phẩm |
| `POST` | `/products` hoặc `/api/products` | Thêm mới sản phẩm kèm tồn kho ban đầu |
| `PUT` | `/products/{id}` hoặc `/api/products/{id}` | Cập nhật thông tin sản phẩm |
| `DELETE` | `/products/{id}` hoặc `/api/products/{id}` | Xóa sản phẩm |
| `GET` | `/inventory` hoặc `/api/inventory` | Lấy danh sách tồn kho toàn bộ sản phẩm |
| `GET` | `/inventory/{productId}` hoặc `/api/inventory/{productId}` | Lấy chi tiết tồn kho của một sản phẩm |
| `POST` | `/inventory/{productId}/stock-in` | Nhập thêm hàng vào kho (Stock In) |
| `PUT` | `/inventory/{productId}/adjust` | Điều chỉnh số lượng tồn kho (Adjust Stock) |
| `GET` | `/api/transactions` | Xem lịch sử 100 giao dịch kho gần nhất |
| `GET` | `/health` | Kiểm tra tình trạng hoạt động (Health Check) |

*Chi tiết đặc tả Request/Response JSON xem tại [docs/api-documentation.md](docs/api-documentation.md).*

---

## 11. Các RPC gRPC

Dịch vụ `InventoryGrpcService` (Port 5003) cung cấp 5 RPCs:
1. `CheckStock(CheckStockRequest)` $\rightarrow$ `CheckStockResponse`: Kiểm tra xem các mặt hàng có đủ hàng không mà không làm thay đổi kho.
2. `ReserveStock(ReserveStockRequest)` $\rightarrow$ `ReserveStockResponse`: Giữ số lượng hàng yêu cầu theo cách nguyên tử (atomic transaction + semaphore).
3. `ReleaseReservation(ReleaseReservationRequest)` $\rightarrow$ `ReleaseReservationResponse`: Giải phóng lượng hàng đã giữ (bù trừ khi lưu đơn thất bại).
4. `CommitReservation(CommitReservationRequest)` $\rightarrow$ `CommitReservationResponse`: Trừ hàng vĩnh viễn sau khi đơn hàng hoàn tất.
5. `GetStock(GetStockRequest)` $\rightarrow$ `GetStockResponse`: Tra cứu số lượng tồn của 1 sản phẩm.

*Chi tiết protobuf và cơ chế lỗi xem tại [docs/grpc-documentation.md](docs/grpc-documentation.md).*

---

## 12. Hướng dẫn Cấu hình

Tất cả cấu hình được quản lý tập trung thông qua file `.env` tại thư mục gốc:

```env
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres123
INVENTORY_DB_NAME=inventory_db
ORDER_DB_NAME=order_db

INVENTORY_DB_PORT=5433
ORDER_DB_PORT=5434
INVENTORY_HTTP_PORT=5001
INVENTORY_GRPC_PORT=5003
ORDER_HTTP_PORT=5002
WEBAPP_PORT=3000

VITE_INVENTORY_API_URL=http://localhost:5001
VITE_ORDER_API_URL=http://localhost:5002
```

---

## 13. Hướng dẫn Chạy bằng Docker Compose

Khởi động toàn bộ 5 containers chỉ với **một dòng lệnh**:

```bash
cd d:\BaiTapLonUDPTPT\MultiServiceInventory
docker compose up --build
```
*(Hoặc `docker-compose up --build` nếu dùng compose v1)*

Sau khi khởi động xong:
- **Giao diện Web App**: Mở trình duyệt tại [http://localhost:3000](http://localhost:3000)
- **Kiểm tra API Order Service**: [http://localhost:5002/orders](http://localhost:5002/orders)
- **Kiểm tra API Inventory Service**: [http://localhost:5001/products](http://localhost:5001/products)

Để tắt hệ thống:
```bash
docker compose down
```

---

## 14. Hướng dẫn Chạy Từng Service Độc lập (Local)

### 14.1. Khởi động 2 cơ sở dữ liệu PostgreSQL
```bash
docker run -d --name local-inv-db -p 5433:5432 -e POSTGRES_DB=inventory_db -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres123 postgres:16-alpine
docker run -d --name local-ord-db -p 5434:5432 -e POSTGRES_DB=order_db -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres123 postgres:16-alpine
```

### 14.2. Chạy Inventory Service (Terminal 1)
```bash
cd d:\BaiTapLonUDPTPT\MultiServiceInventory\src\InventoryService\Inventory.Api
dotnet run
```

### 14.3. Chạy Order Service (Terminal 2)
```bash
cd d:\BaiTapLonUDPTPT\MultiServiceInventory\src\OrderService\Order.Api
dotnet run
```

### 14.4. Chạy Web Client (Terminal 3)
```bash
cd d:\BaiTapLonUDPTPT\MultiServiceInventory\client\webapp
npm run dev
```

---

## 15. Hướng dẫn Kiểm thử API

### Kiểm thử tự động (Unit Tests)
Hệ thống tích hợp 16 bài kiểm thử xUnit bao phủ nghiệp vụ tồn kho và xử lý đơn hàng:
```bash
cd d:\BaiTapLonUDPTPT\MultiServiceInventory
dotnet test
```
**Kết quả thực tế:**
```text
Passed!  - Failed: 0, Passed: 11, Skipped: 0, Total: 11 - InventoryService.Tests.dll
Passed!  - Failed: 0, Passed:  5, Skipped: 0, Total:  5 - OrderService.Tests.dll
Total: 16 Passed, 0 Failed (100% Pass)
```

### Kiểm thử bằng cURL

**1. Tạo đơn hàng thành công:**
```bash
curl -X POST http://localhost:5002/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "Nguyen Van A",
    "customerEmail": "a@example.com",
    "items": [
      {
        "productId": "11111111-0000-0000-0000-000000000001",
        "productName": "Laptop Dell Inspiron 15",
        "unitPrice": 15000000,
        "quantity": 1
      }
    ]
  }'
```

**2. Tạo đơn hàng khi không đủ hàng (Bị từ chối):**
```bash
curl -X POST http://localhost:5002/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "Nguyen Van B",
    "customerEmail": "b@example.com",
    "items": [
      {
        "productId": "11111111-0000-0000-0000-000000000001",
        "productName": "Laptop Dell Inspiron 15",
        "unitPrice": 15000000,
        "quantity": 9999
      }
    ]
  }'
```

---

## 16. Các Kịch bản Demo

Xem chi tiết hướng dẫn thực hành 7 kịch bản demo tại [docs/test-scenarios.md](docs/test-scenarios.md):
1. **Demo 1**: Tạo đơn hàng thành công khi đủ tồn kho $\rightarrow$ Status `Accepted`.
2. **Demo 2**: Tạo đơn hàng thất bại khi vượt quá số lượng có thể bán $\rightarrow$ Status `Rejected`, kho không bị trừ.
3. **Demo 3**: Nhiều đơn hàng mua đồng thời cùng 1 sản phẩm $\rightarrow$ Hệ thống chặn bán vượt tồn an toàn.
4. **Demo 4**: Tắt `inventory-service` $\rightarrow$ Order Service bắt lỗi gRPC timeout, trả về đơn `Rejected` an toàn mà không crash.
5. **Demo 5**: Tra cứu đơn hàng và các mặt hàng trong đơn.
6. **Demo 6**: Quản lý kho, nhập hàng (`Stock In`), điều chỉnh kho (`Adjust Stock`).
7. **Demo 7**: Gửi trùng lặp request với cùng `IdempotencyKey` $\rightarrow$ Không bị trừ kho 2 lần.

---

## 17. Hướng Phát triển Mở rộng

- **Message Broker (RabbitMQ / Apache Kafka)**: Chuyển đổi mô hình cập nhật trạng thái đơn hàng sang Event-Driven Architecture (sử dụng sự kiện `OrderPlacedEvent`, `StockDeductedEvent`).
- **Distributed Tracing (OpenTelemetry + Jaeger)**: Theo dõi request qua Correlation ID xuyên suốt từ Web Client $\rightarrow$ Order API $\rightarrow$ gRPC $\rightarrow$ Inventory API.
- **API Gateway (YARP / Ocelot)**: Cung cấp một điểm vào duy nhất (Single Entry Point) cho toàn bộ backend, hỗ trợ Authentication (JWT) và Rate Limiting.
- **Tích hợp Cổng thanh toán**: Kết nối VNPay, MoMo, ZaloPay trong bước hoàn tất đơn hàng.
