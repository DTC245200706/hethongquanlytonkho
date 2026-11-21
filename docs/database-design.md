# Thiết kế Cơ sở Dữ liệu – MultiServiceInventory

## 1. Nguyên tắc Thiết kế
- **Database-per-Service Pattern**: Mỗi microservice sở hữu một cơ sở dữ liệu PostgreSQL độc lập.
  - `inventory_db` thuộc quyền quản lý duy nhất của **Inventory Service**.
  - `order_db` thuộc quyền quản lý duy nhất của **Order Service**.
- **Không có Foreign Key xuyên cơ sở dữ liệu**: Order Service lưu `ProductId` dạng UUID tham chiếu theo logic, không có ràng buộc khóa ngoại cứng tới `inventory_db`.
- **Đảm bảo tính toàn vẹn**: Dùng khóa chính (PK), khóa ngoại (FK) nội bộ, chỉ mục (Index) trên các cột tìm kiếm và kiểm tra đồng thời (Concurrency Token).

---

## 2. Sơ đồ Thực thể Quan hệ (ERD)

```mermaid
erDiagram
    %% INVENTORY DATABASE
    subgraph INVENTORY_DATABASE ["inventory_db (PostgreSQL)"]
        Products ||--|| InventoryStocks : "1 - 1"
        Products ||--o{ StockTransactions : "1 - N"
        Products ||--o{ InventoryReservations : "1 - N"

        Products {
            uuid ProductId PK
            varchar ProductCode UK
            varchar ProductName
            text Description
            numeric UnitPrice
            timestamptz CreatedAt
            timestamptz UpdatedAt
        }

        InventoryStocks {
            uuid StockId PK
            uuid ProductId FK, UK
            int QuantityInStock
            int QuantityReserved
            timestamptz LastUpdatedAt
        }

        StockTransactions {
            uuid TransactionId PK
            uuid ProductId FK
            varchar TransactionType
            int Quantity
            varchar ReferenceId
            text Note
            timestamptz CreatedAt
        }

        InventoryReservations {
            uuid ReservationId PK
            uuid ProductId FK
            uuid OrderId
            int Quantity
            varchar Status
            varchar IdempotencyKey UK
            timestamptz CreatedAt
            timestamptz UpdatedAt
        }
    end

    %% ORDER DATABASE
    subgraph ORDER_DATABASE ["order_db (PostgreSQL)"]
        Orders ||--|{ OrderItems : "1 - N"

        Orders {
            uuid OrderId PK
            varchar OrderCode UK
            varchar CustomerName
            varchar CustomerEmail
            numeric TotalAmount
            varchar Status
            varchar IdempotencyKey
            timestamptz CreatedAt
            timestamptz UpdatedAt
        }

        OrderItems {
            uuid OrderItemId PK
            uuid OrderId FK
            uuid ProductId
            varchar ProductName
            numeric UnitPrice
            int Quantity
            numeric Subtotal
        }
    end
```

---

## 3. Data Dictionary Chi tiết

### 3.1. Inventory Database (`inventory_db`)

#### Bảng `Products`
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `ProductId` | `UUID` | PK, Not Null | Khóa chính |
| `ProductCode` | `VARCHAR(50)` | Unique, Not Null | Mã sản phẩm (ví dụ: LAPTOP-001) |
| `ProductName` | `VARCHAR(200)` | Not Null | Tên sản phẩm |
| `Description` | `TEXT` | Nullable | Mô tả chi tiết |
| `UnitPrice` | `DECIMAL(18,2)` | Not Null | Giá bán đơn vị (VND) |
| `CreatedAt` | `TIMESTAMPTZ` | Not Null | Thời điểm tạo |
| `UpdatedAt` | `TIMESTAMPTZ` | Not Null | Thời điểm cập nhật |

#### Bảng `InventoryStocks`
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `StockId` | `UUID` | PK, Not Null | Khóa chính |
| `ProductId` | `UUID` | FK $\rightarrow$ Products, Unique | Khóa ngoại tới Products (quan hệ 1-1) |
| `QuantityInStock` | `INT` | Not Null, Default 0 | Số lượng hàng vật lý thực tế trong kho |
| `QuantityReserved` | `INT` | Not Null, Default 0 | Số lượng hàng đang được giữ bởi các đơn hàng |
| `LastUpdatedAt` | `TIMESTAMPTZ` | ConcurrencyToken, Not Null | Dùng cho Optimistic Concurrency Control |

*Thuộc tính tính toán*: `AvailableQuantity = QuantityInStock - QuantityReserved`.

#### Bảng `StockTransactions`
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `TransactionId` | `UUID` | PK, Not Null | Khóa chính |
| `ProductId` | `UUID` | FK $\rightarrow$ Products | Mã sản phẩm phát sinh giao dịch |
| `TransactionType` | `VARCHAR(50)` | Not Null | Loại giao dịch: `StockIn`, `Reserve`, `Release`, `Deduct`, `Adjust` |
| `Quantity` | `INT` | Not Null | Số lượng thay đổi (dương hoặc âm) |
| `ReferenceId` | `VARCHAR(100)` | Nullable | Mã tham chiếu (ReservationId, OrderId hoặc BatchId) |
| `Note` | `TEXT` | Nullable | Ghi chú lý do biến động |
| `CreatedAt` | `TIMESTAMPTZ` | Not Null | Thời điểm giao dịch |

#### Bảng `InventoryReservations`
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `ReservationId` | `UUID` | PK, Not Null | Khóa chính đợt giữ hàng |
| `ProductId` | `UUID` | FK $\rightarrow$ Products | Mã sản phẩm được giữ |
| `OrderId` | `UUID` | Not Null | Mã đơn hàng yêu cầu giữ (không có FK) |
| `Quantity` | `INT` | Not Null | Số lượng giữ |
| `Status` | `VARCHAR(50)` | Not Null | Trạng thái: `Active`, `Released`, `Committed` |
| `IdempotencyKey` | `VARCHAR(200)` | Unique, Not Null | Khóa định danh chống trùng lặp request |
| `CreatedAt` | `TIMESTAMPTZ` | Not Null | Thời điểm giữ |
| `UpdatedAt` | `TIMESTAMPTZ` | Not Null | Thời điểm thay đổi trạng thái |

---

### 3.2. Order Database (`order_db`)

#### Bảng `Orders`
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `OrderId` | `UUID` | PK, Not Null | Khóa chính đơn hàng |
| `OrderCode` | `VARCHAR(50)` | Unique, Not Null | Mã hiển thị: `ORD-yyyyMMddHHmmss-xxxx` |
| `CustomerName` | `VARCHAR(200)` | Not Null | Họ và tên khách hàng |
| `CustomerEmail` | `VARCHAR(200)` | Not Null | Email liên hệ |
| `TotalAmount` | `DECIMAL(18,2)` | Not Null | Tổng giá trị đơn hàng |
| `Status` | `VARCHAR(50)` | Not Null | `Pending`, `Accepted`, `Rejected`, `Cancelled` |
| `IdempotencyKey` | `VARCHAR(200)` | Nullable | Khóa chống trùng lặp |
| `CreatedAt` | `TIMESTAMPTZ` | Not Null | Thời điểm tạo đơn |
| `UpdatedAt` | `TIMESTAMPTZ` | Not Null | Thời điểm cập nhật đơn |

#### Bảng `OrderItems`
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `OrderItemId` | `UUID` | PK, Not Null | Khóa chính chi tiết mặt hàng |
| `OrderId` | `UUID` | FK $\rightarrow$ Orders (Cascade) | Mã đơn hàng cha |
| `ProductId` | `UUID` | Not Null | Mã sản phẩm (tham chiếu logic) |
| `ProductName` | `VARCHAR(200)` | Not Null | Snapshot tên sản phẩm tại thời điểm mua |
| `UnitPrice` | `DECIMAL(18,2)` | Not Null | Snapshot giá sản phẩm tại thời điểm mua |
| `Quantity` | `INT` | Not Null | Số lượng mua |
| `Subtotal` | `DECIMAL(18,2)` | Not Null | Thành tiền = `UnitPrice * Quantity` |

---

## 4. Dữ liệu Mẫu Khởi tạo (Seed Data)

Hệ thống tự động nạp 6 sản phẩm mẫu khi khởi tạo `inventory_db`:
1. `LAPTOP-001` - Laptop Dell Inspiron 15 (15.000.000 VND, tồn kho: 50)
2. `MOUSE-001` - Chuột không dây Logitech (350.000 VND, tồn kho: 100)
3. `KEYBOARD-001` - Bàn phím cơ AKKO (1.200.000 VND, tồn kho: 30)
4. `MONITOR-001` - Màn hình LG 24" (4.500.000 VND, tồn kho: 20)
5. `HEADPHONE-001` - Tai nghe Sony WH-1000XM5 (8.000.000 VND, tồn kho: 15)
6. `USBHUB-001` - USB Hub 7 cổng (450.000 VND, tồn kho: 80)

