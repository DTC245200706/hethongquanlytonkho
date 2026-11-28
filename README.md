<div align="center">
  <h1>MULTI-SERVICE INVENTORY MANAGEMENT SYSTEM</h1>
  <h3>HỆ THỐNG QUẢN LÝ TỒN KHO ĐA DỊCH VỤ</h3>

  <p>
    <a href="https://dotnet.microsoft.com/"><img src="https://img.shields.io/badge/.NET-10.0-512BD4?style=flat-square&logo=dotnet&logoColor=white" alt=".NET 10" /></a>
    <a href="https://learn.microsoft.com/dotnet/csharp/"><img src="https://img.shields.io/badge/C%23-13-239120?style=flat-square&logo=csharp&logoColor=white" alt="C# 13" /></a>
    <a href="https://learn.microsoft.com/aspnet/core/fundamentals/minimal-apis"><img src="https://img.shields.io/badge/ASP.NET%20Core-Minimal%20API-1d4ed8?style=flat-square" alt="Minimal API" /></a>
    <a href="https://grpc.io/"><img src="https://img.shields.io/badge/gRPC-HTTP%2F2-244c5a?style=flat-square&logo=grpc&logoColor=white" alt="gRPC HTTP/2" /></a>
    <a href="https://www.postgresql.org/"><img src="https://img.shields.io/badge/PostgreSQL-16-336791?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 16" /></a>
    <a href="https://docs.docker.com/compose/"><img src="https://img.shields.io/badge/Docker-5%20Containers-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker Compose" /></a>
    <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-18%20%2B%20Vite-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 18" /></a>
    <a href="https://xunit.net/"><img src="https://img.shields.io/badge/Tests-16%20xUnit%20Cases-15803d?style=flat-square" alt="xUnit" /></a>
  </p>

  <p>
    <a href="#1-bài-toán--đối-chiếu-mô-hình-kiến-trúc">Bài toán</a> •
    <a href="#2-kiến-trúc-hệ-thống--quy-hoạch-hạ-tầng">Kiến trúc</a> •
    <a href="#3-luồng-xử-lý-phân-tán--máy-trạng-thái">Luồng xử lý</a> •
    <a href="#4-thiết-kế-cơ-sở-dữ-liệu">Database</a> •
    <a href="#5-các-cơ-chế-kỹ-thuật-phân-tán--chịu-lỗi">Chịu lỗi</a> •
    <a href="#6-giao-diện-người-dùng-web">Giao diện</a> •
    <a href="#8-đặc-tả-chi-tiết-restful-api">API</a> •
    <a href="#9-hướng-dẫn-cài-đặt-kiểm-thử--kịch-bản-demo">Cài đặt & Demo</a>
  </p>
</div>

---

> [!NOTE]
> **Thông tin đồ án:** Bài tập lớn học phần **Phát triển ứng dụng phân tán — Đề tài số 13: Hệ thống quản lý tồn kho đa dịch vụ**.  
> Tài liệu kiến trúc chi tiết xem tại [docs/architecture.md](./docs/architecture.md), thiết kế CSDL tại [docs/database-design.md](./docs/database-design.md), đặc tả API & gRPC tại [docs/api-documentation.md](./docs/api-documentation.md) & [docs/grpc-documentation.md](./docs/grpc-documentation.md), hướng dẫn triển khai tại [docs/deployment-guide.md](./docs/deployment-guide.md) và kịch bản kiểm thử tại [docs/test-scenarios.md](./docs/test-scenarios.md).

---

## Mục lục

1. [Bài toán & Đối chiếu mô hình kiến trúc](#1-bài-toán--đối-chiếu-mô-hình-kiến-trúc)
2. [Kiến trúc hệ thống & Quy hoạch hạ tầng](#2-kiến-trúc-hệ-thống--quy-hoạch-hạ-tầng)
3. [Luồng xử lý phân tán & Máy trạng thái](#3-luồng-xử-lý-phân-tán--máy-trạng-thái)
4. [Thiết kế cơ sở dữ liệu](#4-thiết-kế-cơ-sở-dữ-liệu)
5. [Các cơ chế kỹ thuật phân tán & Chịu lỗi](#5-các-cơ-chế-kỹ-thuật-phân-tán--chịu-lỗi)
6. [Giao diện người dùng Web](#6-giao-diện-người-dùng-web)
7. [Cấu trúc thư mục & Biến môi trường](#7-cấu-trúc-thư-mục--biến-môi-trường)
8. [Đặc tả chi tiết RESTful API](#8-đặc-tả-chi-tiết-restful-api)
9. [Hướng dẫn cài đặt, Kiểm thử & Kịch bản Demo](#9-hướng-dẫn-cài-đặt-kiểm-thử--kịch-bản-demo)

---

## 1. Bài toán & Đối chiếu mô hình kiến trúc

Trong các hệ thống thương mại điện tử và quản lý chuỗi cung ứng hiện đại, việc quản lý kho hàng (**Inventory**) và xử lý đơn hàng (**Order**) là hai nghiệp vụ cốt lõi nhưng có chu kỳ thay đổi, tần suất truy cập và yêu cầu chịu tải khác nhau. Nếu gộp chung vào một khối nguyên khối (*Monolithic*), khi lượng truy cập đặt hàng tăng đột biến, toàn bộ hệ thống quản lý kho cũng sẽ bị nghẽn kết nối và quá tải.

Dự án **MultiServiceInventory** phân tách hệ thống thành các **Microservices** độc lập (**Order Service** và **Inventory Service**), giao tiếp nội bộ qua **gRPC (HTTP/2)** hiệu năng cao, sở hữu cơ sở dữ liệu PostgreSQL riêng biệt và được đóng gói hoàn chỉnh bằng **Docker Compose**.

| Tiêu chí kỹ thuật | Mô hình Monolithic truyền thống | Mô hình Microservices + gRPC trong dự án |
| :--- | :--- | :--- |
| **Tính độc lập dịch vụ** | Mọi module dùng chung một tiến trình; thay đổi nhỏ phải build và deploy lại toàn bộ. | **Loose Coupling**: `Order Service` và `Inventory Service` build, test, scale hoàn toàn độc lập. |
| **Giao tiếp liên dịch vụ** | Gọi hàm nội bộ hoặc REST/JSON chậm và tốn băng thông tuần tự hóa. | **gRPC (HTTP/2 Protocol Buffers)**: Truyền tải nhị phân tốc độ cao, hợp đồng chặt chẽ qua `inventory.proto`. |
| **Độc lập dữ liệu** | Dùng chung 1 CSDL, dễ truy vấn chéo bảng gây khóa lẫn nhau. | **Database-per-Service**: `order_db` (5434) và `inventory_db` (5433) tách biệt hoàn toàn. |
| **Chống bán vượt tồn (No Over-selling)** | Dễ xảy ra *Race Condition* khi nhiều request đặt hàng cùng đọc tồn kho cùng lúc. | Kết hợp `Semaphore`, **Database Transaction** và **Optimistic Concurrency Control**, không bao giờ âm kho. |
| **Toàn vẹn giao dịch phân tán** | Dựa vào ACID cục bộ, khó tách rời khi mở rộng nhiều máy chủ. | Mô hình giữ hàng (`Reserve`) — trừ hàng (`Commit`) kèm **Compensating Transaction (`ReleaseReservation`)**. |
| **Chống trùng lặp (Idempotency)** | Request retry dễ gây trừ kho nhiều lần. | Mọi lệnh `ReserveStock` gắn `IdempotencyKey` bảo đảm retry không trừ kho lần hai. |

---

## 2. Kiến trúc hệ thống & Quy hoạch hạ tầng

```text
                        CLIENT / WEB APP (React 18 + Vite + Nginx - Port 3001)
                                                  |
                       +--------------------------+--------------------------+
                       |                                                     |
            REST API (HTTP:5002)                                  REST API (HTTP:5001)
                       |                                                     |
                       v                                                     v
                ORDER SERVICE                                        INVENTORY SERVICE
         (ASP.NET Core Minimal API)                           (ASP.NET Core Minimal API + gRPC)
                       |                                                     |
                       |                  gRPC (HTTP/2 :5003)                |
                       +---------------------------------------------------->|
                       |                                                     |
                       v                                                     v
                   ORDER DB                                             INVENTORY DB
             (PostgreSQL - Port 5434)                              (PostgreSQL - Port 5433)
```

### 2.1. Quy hoạch 5 dịch vụ trong `docker-compose.yml`

Toàn bộ các container giao tiếp nội bộ với nhau thông qua tên dịch vụ (*service name*) trên mạng cầu nối riêng `inventory-net`:

| Dịch vụ | Container Name | Cổng Host | Cổng Nội bộ | Vai trò & Địa chỉ truy cập |
| :--- | :--- | :---: | :---: | :--- |
| **Web App** | `inventory_webapp` | `3001` | `80` | Giao diện quản trị React 18 + Nginx (`http://localhost:3001`) |
| **Order Service** | `order_service` | `5002` | `5002` | Minimal API quản lý đơn hàng & gRPC Client (`http://localhost:5002`) |
| **Inventory Service** | `inventory_service` | `5001` / `5003` | `5001` / `5003` | Minimal API quản lý kho (`:5001`) & gRPC Server HTTP/2 (`:5003`) |
| **PostgreSQL Inventory** | `inventory_postgres` | `5433` | `5432` | Cơ sở dữ liệu tồn kho `inventory_db` (`postgres` / `postgres123`) |
| **PostgreSQL Order** | `order_postgres` | `5434` | `5432` | Cơ sở dữ liệu đơn hàng `order_db` (`postgres` / `postgres123`) |

### 2.2. Hợp đồng giao tiếp gRPC (`inventory.proto`)

File Protocol Buffer dùng chung tại `src/Shared/Grpc.Contracts/Protos/inventory.proto`. Dịch vụ `InventoryGrpcService` (Port `5003`) cung cấp **5 RPCs**:

| RPC Method | Request $\rightarrow$ Response | Mục đích sử dụng |
| :--- | :--- | :--- |
| `CheckStock` | `CheckStockRequest` $\rightarrow$ `CheckStockResponse` | Kiểm tra xem danh sách mặt hàng có đủ tồn kho khả dụng không (không làm thay đổi kho). |
| `ReserveStock` | `ReserveStockRequest` $\rightarrow$ `ReserveStockResponse` | Giữ số lượng hàng yêu cầu nguyên tử (atomic transaction + semaphore + `IdempotencyKey`). |
| `ReleaseReservation` | `ReleaseReservationRequest` $\rightarrow$ `ReleaseReservationResponse` | Giải phóng lượng hàng đã giữ (bù trừ khi lưu đơn hàng vào `order_db` thất bại hoặc hủy đơn). |
| `CommitReservation` | `CommitReservationRequest` $\rightarrow$ `CommitReservationResponse` | Trừ hàng vĩnh viễn (`QuantityInStock` & `QuantityReserved`) sau khi đơn hàng hoàn tất. |
| `GetStock` | `GetStockRequest` $\rightarrow$ `GetStockResponse` | Tra cứu nhanh số lượng tồn kho của một sản phẩm cụ thể. |

---

## 3. Luồng xử lý phân tán & Máy trạng thái

### 3.1. Sơ đồ tuần tự xử lý tạo đơn hàng (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor Client as Web Client (:3001)
    participant OrderApi as Order Service (:5002)
    participant OrderDB as Order DB (:5434)
    participant Grpc as Inventory gRPC (:5003)
    participant InvDB as Inventory DB (:5433)

    Client->>OrderApi: POST /orders (Khách hàng, Mặt hàng, Số lượng)
    OrderApi->>OrderApi: Validate dữ liệu đầu vào (Số lượng > 0)
    OrderApi->>OrderDB: Lưu đơn hàng với trạng thái Pending
    OrderApi->>Grpc: ReserveStock (OrderId, IdempotencyKey, Items)

    alt Không đủ tồn kho (AvailableQuantity < Số lượng yêu cầu)
        Grpc-->>OrderApi: ReserveStockResponse (Success = false, ErrorCode = "INSUFFICIENT_STOCK")
        OrderApi->>OrderDB: Cập nhật Status = Rejected
        OrderApi-->>Client: Trả về đơn hàng Status = Rejected (Không trừ kho)
    else Đủ tồn kho
        Grpc->>InvDB: Tăng QuantityReserved, ghi StockTransaction "Reserve"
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

### 3.2. Máy trạng thái vòng đời đơn hàng (`OrderStatus`)

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Pending : POST /orders
    Pending --> Accepted : gRPC ReserveStock thành công
    Pending --> Rejected : Hết tồn kho / Lỗi gRPC Timeout
    Accepted --> Cancelled : Hủy đơn & ReleaseReservation
    Rejected --> [*]
    Cancelled --> [*]
```

---

## 4. Thiết kế cơ sở dữ liệu

Hệ thống áp dụng nguyên tắc **Database-per-Service**, tách riêng hai cơ sở dữ liệu PostgreSQL 16 độc lập:

```mermaid
erDiagram
    PRODUCTS ||--|| INVENTORY_STOCKS : "có tồn kho"
    PRODUCTS ||--o{ STOCK_TRANSACTIONS : "phát sinh biến động"
    PRODUCTS ||--o{ INVENTORY_RESERVATIONS : "được giữ chỗ"
    ORDERS ||--|{ ORDER_ITEMS : "bao gồm"

    PRODUCTS {
        uuid ProductId PK
        varchar ProductCode
        varchar ProductName
        decimal UnitPrice
        text Description
    }

    INVENTORY_STOCKS {
        uuid StockId PK
        uuid ProductId FK
        int QuantityInStock
        int QuantityReserved
        timestamptz LastUpdatedAt
    }

    STOCK_TRANSACTIONS {
        uuid TransactionId PK
        uuid ProductId FK
        varchar TransactionType
        int Quantity
        varchar Note
        timestamptz CreatedAt
    }

    INVENTORY_RESERVATIONS {
        uuid ReservationId PK
        uuid ProductId FK
        uuid OrderId
        int Quantity
        varchar Status
        varchar IdempotencyKey
    }

    ORDERS {
        uuid OrderId PK
        varchar OrderCode
        varchar CustomerName
        varchar CustomerEmail
        decimal TotalAmount
        varchar Status
        timestamptz CreatedAt
    }

    ORDER_ITEMS {
        uuid OrderItemId PK
        uuid OrderId FK
        uuid ProductId
        varchar ProductName
        decimal UnitPrice
        int Quantity
        decimal Subtotal
    }
```

- **Inventory Database (`inventory_db`)**:
  - `Products`: Lưu thông tin danh mục sản phẩm.
  - `InventoryStocks`: Theo dõi `QuantityInStock` (tồn vật lý), `QuantityReserved` (đang giữ cho đơn) và tính toán `AvailableQuantity = QuantityInStock - QuantityReserved`.
  - `StockTransactions`: Ghi vết toàn bộ biến động kho (`StockIn`, `Reserve`, `Release`, `Commit`, `Adjust`).
  - `InventoryReservations`: Lưu thông tin các đợt giữ hàng kèm `IdempotencyKey`.
- **Order Database (`order_db`)**:
  - `Orders`: Lưu đơn hàng tổng quát và trạng thái xử lý.
  - `OrderItems`: Chi tiết từng mặt hàng thuộc đơn hàng.

*Chi tiết schema và chỉ mục xem thêm tại [docs/database-design.md](./docs/database-design.md).*

---

## 5. Các cơ chế kỹ thuật phân tán & Chịu lỗi

1. **Clean Architecture trong từng Microservice:**  
   Cả `InventoryService` và `OrderService` đều được tổ chức rõ ràng theo 4 tầng: `Domain` $\rightarrow$ `Application` $\rightarrow$ `Infrastructure` $\rightarrow$ `Api`.
2. **Chống bán vượt tồn (No Over-selling):**  
   Sử dụng `Semaphore` kết hợp **Database Transaction** và **Optimistic Concurrency Control** tại `InventoryService` để bảo đảm khi nhiều đơn hàng đặt cùng lúc không bao giờ làm âm `AvailableQuantity`.
3. **Cơ chế Idempotent gRPC:**  
   Mỗi yêu cầu `ReserveStock` gửi kèm `IdempotencyKey`. Nếu mạng bị ngắt và `OrderService` gửi lại yêu cầu, `InventoryService` nhận diện khóa trùng và trả về kết quả cũ, không trừ kho lần hai.
4. **Saga Compensating Transaction (`ReleaseReservation`):**  
   Nếu `InventoryService` đã giữ hàng thành công nhưng `OrderService` gặp sự cố khi lưu vào `order_db`, `OrderService` tự động phát lệnh gRPC `ReleaseReservation` để hoàn trả lượng hàng đã giữ.
5. **Kênh truyền dẫn HTTP/2 Cleartext & Deadline:**  
   Giao tiếp nội bộ trong Docker Network qua `http://inventory-service:5003` (HTTP/2 không TLS) với **Timeout/Deadline 30 giây**; khi `inventory-service` ngừng hoạt động, `OrderService` bắt lỗi timeout và chuyển đơn sang `Rejected` an toàn mà không crash.

---

## 6. Giao diện người dùng Web

Giao diện Web Client được xây dựng với **React 18, TypeScript, Vite, Tailwind CSS, Recharts và Lucide Icons**, phục vụ qua Nginx tại `http://localhost:3001`:

- **Dashboard Tổng quan:** Hiển thị chỉ số tổng sản phẩm, tổng đơn hàng, lượng hàng đang giữ chỗ, biểu đồ trực quan và danh sách hoạt động gần đây.
- **Quản lý Sản phẩm & Tồn kho:** Thêm/sửa/xóa sản phẩm, nhập kho (`Stock In`), điều chỉnh tồn kho (`Adjust Stock`) và theo dõi lịch sử 100 biến động kho gần nhất.
- **Tạo & Theo dõi Đơn hàng:** Tạo đơn hàng đa mặt hàng, kiểm tra tự động phản hồi `Accepted` / `Rejected` từ luồng gRPC và xem chi tiết từng `OrderItem`.

---

## 7. Cấu trúc thư mục & Biến môi trường

### 7.1. Cây thư mục dự án

```text
MultiServiceInventory/
├── client/
│   └── webapp/                             # Giao diện Web (React 18 + TypeScript + Vite + Tailwind)
│       ├── src/                            # api/, components/, pages/, types/
│       └── Dockerfile                      # Multi-stage build phục vụ qua Nginx
├── docs/                                   # Tài liệu phân tích & hướng dẫn chi tiết
│   ├── api-documentation.md
│   ├── architecture.md
│   ├── database-design.md
│   ├── deployment-guide.md
│   ├── grpc-documentation.md
│   └── test-scenarios.md
├── src/
│   ├── Shared/Grpc.Contracts/
│   │   └── Protos/inventory.proto          # Hợp đồng gRPC dùng chung giữa 2 service
│   ├── InventoryService/
│   │   ├── Inventory.Domain/               # Thực thể Product, InventoryStock, StockTransaction, Reservation
│   │   ├── Inventory.Application/
│   │   ├── Inventory.Infrastructure/       # InventoryDbContext (EF Core + PostgreSQL)
│   │   ├── Inventory.Api/                  # Minimal API (:5001) & InventoryGrpcServiceImpl (:5003)
│   │   └── Dockerfile
│   └── OrderService/
│       ├── Order.Domain/                   # Thực thể Order, OrderItem
│       ├── Order.Application/              # OrderService, OrderDtos, InventoryGrpcClient
│       ├── Order.Infrastructure/           # OrderDbContext, OrderRepository
│       ├── Order.Api/                      # Minimal API (:5002)
│       └── Dockerfile
├── tests/
│   ├── InventoryService.Tests/             # 11 Unit Tests nghiệp vụ tồn kho (xUnit + Moq)
│   ├── OrderService.Tests/                 # 5 Unit Tests nghiệp vụ đơn hàng & gRPC client
│   └── IntegrationTests/
├── .env.example                            # Mẫu biến môi trường cấu hình
├── docker-compose.yml                      # Điều phối trọn gói 5 containers & volumes
└── MultiServiceInventory.sln               # Tệp Solution .NET 10
```

### 7.2. Danh mục biến môi trường cấu hình (`.env`)

| Biến môi trường | Giá trị mặc định (`.env.example`) | Ý nghĩa |
| :--- | :--- | :--- |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` | `postgres` / `postgres123` | Tài khoản quản trị cơ sở dữ liệu PostgreSQL 16. |
| `INVENTORY_DB_NAME` / `ORDER_DB_NAME` | `inventory_db` / `order_db` | Tên 2 cơ sở dữ liệu tách biệt của 2 service. |
| `INVENTORY_DB_PORT` / `ORDER_DB_PORT` | `5433` / `5434` | Cổng ánh xạ PostgreSQL ra máy host. |
| `INVENTORY_HTTP_PORT` / `INVENTORY_GRPC_PORT` | `5001` / `5003` | Cổng REST API và gRPC HTTP/2 của `InventoryService`. |
| `ORDER_HTTP_PORT` | `5002` | Cổng REST API của `OrderService`. |
| `WEBAPP_PORT` | `3001` | Cổng truy cập giao diện Web Client trên máy host. |
| `VITE_INVENTORY_API_URL` / `VITE_ORDER_API_URL` | `http://localhost:5001` / `http://localhost:5002` | Địa chỉ API backend mà Web Client gọi tới. |

---

## 8. Đặc tả chi tiết RESTful API

### 8.1. Order Service API (Port `5002`)

| Phương thức | Endpoint | Chức năng |
| :---: | :--- | :--- |
| `POST` | `/orders` hoặc `/api/orders` | Tạo đơn hàng mới (xác thực và gọi gRPC giữ kho) |
| `GET` | `/orders` hoặc `/api/orders` | Lấy danh sách toàn bộ đơn hàng |
| `GET` | `/orders/{id}` hoặc `/api/orders/{id}` | Lấy thông tin chi tiết một đơn hàng |
| `GET` | `/orders/{id}/items` hoặc `/api/orders/{id}/items` | Lấy danh sách sản phẩm trong đơn hàng |
| `GET` | `/health` | Kiểm tra tình trạng hoạt động (Health Check) |

### 8.2. Inventory Service API (Port `5001`)

| Phương thức | Endpoint | Chức năng |
| :---: | :--- | :--- |
| `GET` | `/products` hoặc `/api/products` | Lấy danh sách sản phẩm và tồn kho |
| `GET` | `/products/{id}` hoặc `/api/products/{id}` | Lấy chi tiết một sản phẩm |
| `POST` | `/products` hoặc `/api/products` | Thêm mới sản phẩm kèm tồn kho ban đầu |
| `PUT` | `/products/{id}` hoặc `/api/products/{id}` | Cập nhật thông tin sản phẩm |
| `DELETE` | `/products/{id}` hoặc `/api/products/{id}` | Xóa sản phẩm |
| `GET` | `/inventory` hoặc `/api/inventory` | Lấy danh sách tồn kho toàn bộ sản phẩm |
| `GET` | `/inventory/{productId}` hoặc `/api/inventory/{productId}` | Lấy chi tiết tồn kho của một sản phẩm |
| `POST` | `/inventory/{productId}/stock-in` | Nhập thêm hàng vào kho (`Stock In`) |
| `PUT` | `/inventory/{productId}/adjust` | Điều chỉnh số lượng tồn kho (`Adjust Stock`) |
| `GET` | `/api/transactions` | Xem lịch sử 100 giao dịch kho gần nhất |
| `GET` | `/health` | Kiểm tra tình trạng hoạt động (Health Check) |

<details>
<summary><b>Xem ví dụ lệnh gọi API mẫu (cURL)</b></summary>

<br/>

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

**2. Tạo đơn hàng khi không đủ hàng (Bị từ chối `Rejected`):**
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

</details>

---

## 9. Hướng dẫn cài đặt, Kiểm thử & Kịch bản Demo

### 9.1. Khởi chạy hệ thống

#### Phương án A: Khởi chạy tự động bằng Docker Compose (Khuyến nghị)

```bash
git clone https://github.com/DTC245200706/hethongquanlytonkho.git
cd hethongquanlytonkho
docker compose up -d --build
```

Sau khi khởi động xong:
- **Giao diện Web App:** [http://localhost:3001](http://localhost:3001)
- **Order Service API:** [http://localhost:5002/orders](http://localhost:5002/orders)
- **Inventory Service API:** [http://localhost:5001/products](http://localhost:5001/products)

Dừng toàn bộ hệ thống:
```bash
docker compose down
```

#### Phương án B: Chạy trực tiếp từng service (Local)

```bash
# 1. Khởi động 2 cơ sở dữ liệu PostgreSQL 16
docker run -d --name local-inv-db -p 5433:5432 -e POSTGRES_DB=inventory_db -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres123 postgres:16-alpine
docker run -d --name local-ord-db -p 5434:5432 -e POSTGRES_DB=order_db -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres123 postgres:16-alpine

# 2. Mở các cửa sổ Terminal độc lập để chạy từng dịch vụ
dotnet run --project src/InventoryService/Inventory.Api
dotnet run --project src/OrderService/Order.Api

# 3. Chạy Web Client
cd client/webapp && npm install && npm run dev
```

### 9.2. Thực thi bộ kiểm thử tự động (`xUnit`)

```bash
dotnet test
```

```text
Passed!  - Failed: 0, Passed: 11, Skipped: 0, Total: 11 - InventoryService.Tests.dll
Passed!  - Failed: 0, Passed:  5, Skipped: 0, Total:  5 - OrderService.Tests.dll
Total: 16 Passed, 0 Failed (100% Pass)
```

### 9.3. Bảy kịch bản Demo thực tế

Xem hướng dẫn chi tiết tại [docs/test-scenarios.md](./docs/test-scenarios.md):
1. **Demo 1 — Đặt hàng thành công:** Đủ tồn kho $\rightarrow$ gRPC `ReserveStock` thành công $\rightarrow$ đơn hàng `Accepted`.
2. **Demo 2 — Hết tồn kho:** Số lượng đặt vượt quá `AvailableQuantity` $\rightarrow$ đơn hàng `Rejected`, kho không bị trừ.
3. **Demo 3 — Chống bán vượt tồn đồng thời:** Nhiều request mua cùng lúc 1 sản phẩm $\rightarrow$ khóa đồng bộ ngăn âm kho.
4. **Demo 4 — Chịu lỗi khi tắt `inventory-service`:** `OrderService` bắt lỗi gRPC timeout và trả về đơn `Rejected` an toàn, không crash.
5. **Demo 5 — Tra cứu đơn hàng:** Xem danh sách đơn và chi tiết từng `OrderItem`.
6. **Demo 6 — Quản trị kho:** Thực hiện nhập hàng (`Stock In`) và điều chỉnh tồn kho (`Adjust Stock`).
7. **Demo 7 — Idempotency:** Gửi trùng lặp request với cùng `IdempotencyKey` $\rightarrow$ không trừ kho hai lần.

---

<div align="center">
  <sub>Đề tài số 13 — Học phần Phát triển ứng dụng phân tán • Mã nguồn xây dựng với C#, .NET 10, gRPC, PostgreSQL 16 & React 18</sub>
</div>
