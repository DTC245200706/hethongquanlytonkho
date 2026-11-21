# Kiến trúc Hệ thống – MultiServiceInventory

## 1. Tổng quan Kiến trúc

MultiServiceInventory là một hệ thống quản lý tồn kho và đơn hàng theo kiến trúc Microservices phân tán, được xây dựng trên nền tảng **.NET 10** (C#) và giao diện **React 18 + TypeScript + Tailwind CSS**.

Hệ thống bao gồm hai dịch vụ backend độc lập:
- **Inventory Service**: Quản lý thông tin sản phẩm, quản lý kho hàng (số lượng tồn, số lượng đang giữ, số lượng có thể bán), lịch sử giao dịch kho và tiếp nhận các yêu cầu gRPC từ Order Service.
- **Order Service**: Tiếp nhận đơn hàng từ khách hàng qua REST API, phối hợp với Inventory Service qua giao tiếp gRPC hiệu năng cao để xác thực và giữ hàng, lưu trữ đơn hàng và theo dõi trạng thái đơn hàng.

Mỗi service sở hữu cơ sở dữ liệu PostgreSQL độc lập (Database-per-Service pattern), không truy cập trực tiếp chéo database của nhau.

---

## 2. Sơ đồ Kiến trúc Tổng thể

```mermaid
graph TD
    Client["Web Client / React Dashboard (Port 3000)"]
    
    subgraph Client_Boundary["Giao tiếp Client - Service (HTTP/JSON REST API)"]
        Client -->|"REST API (HTTP:5001)"| InvApi["Inventory Service REST API"]
        Client -->|"REST API (HTTP:5002)"| OrdApi["Order Service REST API"]
    end

    subgraph Inventory_Boundary["Inventory Microservice"]
        InvApi --> InvApp["Inventory Application"]
        InvApp --> InvRepo["Inventory Repositories"]
        InvRepo --> InvDB[("PostgreSQL: inventory_db (Port 5433)")]
        GrpcServer["Inventory gRPC Server (HTTP/2:5003)"] --> InvApp
    end

    subgraph Order_Boundary["Order Microservice"]
        OrdApi --> OrdApp["Order Application"]
        OrdApp --> OrdRepo["Order Repositories"]
        OrdRepo --> OrdDB[("PostgreSQL: order_db (Port 5434)")]
        OrdApp -->|"gRPC Client Call"| GrpcServer
    end
```

---

## 3. Các thành phần chính

### 3.1. Inventory Service
- **Nhiệm vụ**:
  - Quản lý danh mục sản phẩm (CRUD sản phẩm).
  - Quản lý số lượng tồn kho theo công thức:
    $$\text{AvailableQuantity} = \text{QuantityInStock} - \text{QuantityReserved}$$
  - Cung cấp gRPC endpoint (`InventoryGrpcService`) hỗ trợ kiểm tra tồn kho (`CheckStock`), giữ kho (`ReserveStock`), giải phóng giữ kho (`ReleaseReservation`), xác nhận trừ kho (`CommitReservation`) và tra cứu tồn kho (`GetStock`).
  - Ghi vết lịch sử mọi biến động kho (`StockTransactions`) theo các loại: `StockIn`, `Reserve`, `Release`, `Deduct`, `Adjust`.
- **Cơ sở dữ liệu**: PostgreSQL (`inventory_db`).

### 3.2. Order Service
- **Nhiệm vụ**:
  - Tiếp nhận yêu cầu tạo đơn từ client (`POST /orders`).
  - Xác thực tính hợp lệ của dữ liệu đầu vào (tên, email, danh sách mặt hàng, số lượng > 0).
  - Gọi Inventory Service qua gRPC để giữ hàng.
  - Xử lý kết quả gRPC: Nếu đủ hàng $\rightarrow$ cập nhật trạng thái `Accepted`; nếu không đủ hàng $\rightarrow$ cập nhật trạng thái `Rejected` mà không làm thay đổi tồn kho thực tế.
  - Cơ chế bù trừ (Compensating Transaction): Nếu giữ hàng thành công nhưng quá trình lưu đơn hàng tại Order DB gặp sự cố, Order Service sẽ gửi yêu cầu gRPC `ReleaseReservation` để giải phóng lượng hàng đã giữ, đảm bảo tính nhất quán cuối cùng.
  - Tra cứu đơn hàng (`GET /orders`, `GET /orders/{id}`, `GET /orders/{id}/items`).
- **Cơ sở dữ liệu**: PostgreSQL (`order_db`).

### 3.3. Web Client (Dashboard Quản trị)
- **Công nghệ**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts, React Hot Toast.
- **Tính năng**:
  - **Dashboard tổng quan**: Thống kê số lượng sản phẩm, tổng tồn kho, sản phẩm sắp hết (<10), tổng đơn hàng, đơn Accepted/Rejected, biểu đồ tròn và danh sách đơn mới nhất.
  - **Quản lý sản phẩm**: Bảng danh sách, tìm kiếm, thêm sản phẩm mới (kèm tồn kho ban đầu), sửa, xóa sản phẩm.
  - **Quản lý tồn kho**: Xem số lượng thực tế, đang giữ, có thể bán, cảnh báo sắp hết/hết hàng, thao tác nhập kho (`Stock In`) và điều chỉnh kho (`Adjust Stock`).
  - **Quản lý đơn hàng**: Danh sách đơn, lọc theo trạng thái, xem chi tiết sản phẩm trong đơn, tổng tiền, trạng thái đơn.
  - **Tạo đơn hàng**: Chọn sản phẩm từ danh sách tồn kho, nhập số lượng, tự động tính thành tiền, gửi yêu cầu tạo đơn và hiển thị kết quả tức thì.

---

## 4. Sequence Diagram – Luồng Tạo Đơn Hàng

```mermaid
sequenceDiagram
    autonumber
    actor User as Khách hàng / Quản trị viên
    participant UI as Web App (React)
    participant OrderApi as Order Service (REST API)
    participant OrderDB as Order Database (PostgreSQL)
    participant GrpcClient as Order gRPC Client
    participant GrpcServer as Inventory gRPC Server
    participant InvDB as Inventory Database (PostgreSQL)

    User->>UI: Chọn sản phẩm, số lượng, điền thông tin và nhấn "Đặt hàng"
    UI->>OrderApi: POST /orders (CustomerName, Email, Items, IdempotencyKey)
    OrderApi->>OrderApi: Validate dữ liệu đầu vào (items > 0, qty > 0, email hợp lệ)
    
    OrderApi->>OrderDB: Lưu đơn hàng tạm thời (Status = Pending)
    OrderApi->>GrpcClient: Yêu cầu giữ kho ReserveStock(OrderId, IdempotencyKey, Items)
    GrpcClient->>GrpcServer: Giao tiếp gRPC HTTP/2 qua mạng Docker

    alt Inventory Service không phản hồi (Timeout / Service Down)
        GrpcServer--xGrpcClient: RpcException (Unavailable / DeadlineExceeded)
        OrderApi->>OrderDB: Cập nhật Order.Status = Rejected
        OrderApi-->>UI: Trả về kết quả Order (Status = Rejected, Lỗi kết nối kho)
        UI-->>User: Thông báo: "Kho không phản hồi, đơn hàng bị từ chối"
    else Kiểm tra kho tại Inventory Service
        GrpcServer->>InvDB: BEGIN TRANSACTION (kèm Semaphore đồng thời)
        GrpcServer->>InvDB: Kiểm tra IdempotencyKey trong InventoryReservations
        GrpcServer->>InvDB: SELECT InventoryStock WHERE ProductId IN (...)
        
        alt Không đủ số lượng có thể bán (AvailableQuantity < Quantity)
            GrpcServer->>InvDB: ROLLBACK TRANSACTION
            GrpcServer-->>GrpcClient: ReserveStockResponse(Success=false, ErrorCode="INSUFFICIENT_STOCK")
            OrderApi->>OrderDB: Cập nhật Order.Status = Rejected
            OrderApi-->>UI: Trả về kết quả Order (Status = Rejected)
            UI-->>User: Thông báo đỏ: "Đơn hàng bị từ chối do không đủ tồn kho"
        else Đủ tồn kho cho tất cả sản phẩm
            GrpcServer->>InvDB: UPDATE InventoryStock: QuantityReserved += Quantity
            GrpcServer->>InvDB: INSERT InventoryReservations (Status = Active)
            GrpcServer->>InvDB: INSERT StockTransactions (Type = Reserve)
            GrpcServer->>InvDB: COMMIT TRANSACTION
            GrpcServer-->>GrpcClient: ReserveStockResponse(Success=true, ReservationId=...)

            OrderApi->>OrderDB: Cập nhật Order.Status = Accepted, lưu chi tiết OrderItems
            
            alt Lưu Order DB thất bại (Lỗi CSDL)
                OrderApi->>GrpcClient: ReleaseReservation(ReservationId) [Cơ chế bù trừ]
                GrpcClient->>GrpcServer: ReleaseReservation RPC
                GrpcServer->>InvDB: Hoàn lại QuantityReserved, đánh dấu Released
                OrderApi-->>UI: Trả về lỗi 500 (Giao dịch thất bại, kho đã được hoàn)
            else Lưu Order DB thành công
                OrderApi-->>UI: Trả về HTTP 200 (OrderDto: Status = Accepted)
                UI-->>User: Thông báo xanh: "Đơn hàng đã được tạo thành công!" và chuyển đến chi tiết
            end
        end
    end
```

---

## 5. Chiến lược Xử lý Đồng thời & Idempotency

1. **Chống Over-reservation (Bán vượt tồn)**:
   - Tại Inventory Service, thao tác `ReserveStock` được bảo vệ bằng `SemaphoreSlim(1, 1)` kết hợp database transaction.
   - Thao tác kiểm tra và cập nhật `QuantityReserved` diễn ra nguyên tử (atomic), đảm bảo hai đơn hàng gửi đồng thời không bao giờ giữ vượt quá `AvailableQuantity`.
2. **Idempotency (Chống xử lý lặp)**:
   - Mỗi request tạo đơn mang theo `IdempotencyKey`.
   - Nếu client retry gửi lại request với cùng key, Inventory Service tra cứu bảng `InventoryReservations` và trả về kết quả đã giữ trước đó thay vì tăng thêm `QuantityReserved`.
3. **Optimistic Concurrency**:
   - `InventoryStock.LastUpdatedAt` được cấu hình làm concurrency token trong EF Core, ngăn ngừa xung đột dữ liệu khi có nhiều tiến trình cập nhật kho đồng thời.

