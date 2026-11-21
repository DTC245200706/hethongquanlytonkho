# Tài liệu Giao tiếp gRPC – MultiServiceInventory

## 1. Giới thiệu
Trong kiến trúc của hệ thống, gRPC là giao thức giao tiếp liên dịch vụ (inter-service communication) bắt buộc giữa **Order Service** (vai trò gRPC Client) và **Inventory Service** (vai trò gRPC Server).

Giao tiếp diễn ra trên giao thức **HTTP/2**, sử dụng định dạng nhị phân **Protocol Buffers (protobuf)** giúp tăng tốc độ truyền tải, giảm độ trễ (latency), tiết kiệm băng thông và cung cấp cơ chế strongly-typed giữa các microservices.

---

## 2. File Contract Protocol Buffer (`inventory.proto`)

Được lưu tại: `src/Shared/Grpc.Contracts/Protos/inventory.proto`

```protobuf
syntax = "proto3";

option csharp_namespace = "Grpc.Contracts";

package inventory;

service InventoryGrpcService {
  // Kiểm tra tồn kho trước khi đặt
  rpc CheckStock(CheckStockRequest) returns (CheckStockResponse);

  // Giữ kho khi đặt hàng
  rpc ReserveStock(ReserveStockRequest) returns (ReserveStockResponse);

  // Giải phóng kho đã giữ (cơ chế bù trừ khi lưu đơn thất bại hoặc hủy đơn)
  rpc ReleaseReservation(ReleaseReservationRequest) returns (ReleaseReservationResponse);

  // Xác nhận trừ kho vĩnh viễn từ hàng đã giữ
  rpc CommitReservation(CommitReservationRequest) returns (CommitReservationResponse);

  // Tra cứu tồn kho của một sản phẩm
  rpc GetStock(GetStockRequest) returns (GetStockResponse);
}

// ---------------- CHECK STOCK ----------------
message CheckStockRequest {
  repeated CheckStockItem items = 1;
}

message CheckStockItem {
  string product_id = 1;
  int32 quantity = 2;
}

message CheckStockResponse {
  bool all_available = 1;
  repeated StockCheckResult results = 2;
}

message StockCheckResult {
  string product_id = 1;
  int32 available_quantity = 2;
  bool is_available = 3;
}

// ---------------- RESERVE STOCK ----------------
message ReserveStockRequest {
  string order_id = 1;
  string idempotency_key = 2;
  repeated ReserveStockItem items = 3;
}

message ReserveStockItem {
  string product_id = 1;
  int32 quantity = 2;
}

message ReserveStockResponse {
  bool success = 1;
  string reservation_id = 2;
  string message = 3;
  string error_code = 4;
  repeated ReserveItemResult item_results = 5;
}

message ReserveItemResult {
  string product_id = 1;
  bool success = 2;
  int32 available_quantity = 3;
}

// ---------------- RELEASE RESERVATION ----------------
message ReleaseReservationRequest {
  string reservation_id = 1;
}

message ReleaseReservationResponse {
  bool success = 1;
  string message = 2;
}

// ---------------- COMMIT RESERVATION ----------------
message CommitReservationRequest {
  string reservation_id = 1;
}

message CommitReservationResponse {
  bool success = 1;
  string message = 2;
}

// ---------------- GET STOCK ----------------
message GetStockRequest {
  string product_id = 1;
}

message GetStockResponse {
  string product_id = 1;
  int32 quantity_in_stock = 2;
  int32 quantity_reserved = 3;
  int32 available_quantity = 4;
}
```

---

## 3. Đặc tả Các RPCs

### 3.1. `CheckStock`
- **Mục đích**: Kiểm tra xem toàn bộ các sản phẩm yêu cầu có đủ hàng để bán hay không mà không thực hiện bất kỳ thay đổi nào trong cơ sở dữ liệu.
- **Quy tắc**:
  - `is_available = (AvailableQuantity >= requested.quantity)`.
  - `all_available = true` khi và chỉ khi mọi item đều thỏa mãn `is_available`.

### 3.2. `ReserveStock`
- **Mục đích**: Giữ số lượng hàng cần thiết cho đơn hàng. Đây là bước then chốt trong luồng tạo đơn.
- **Cơ chế an toàn (Thread Safety & Concurrency)**:
  - Sử dụng `SemaphoreSlim(1, 1)` tại tầng ứng dụng để tuần tự hóa các yêu cầu giữ kho trên tài nguyên dùng chung.
  - Sử dụng Database Transaction (`BeginTransactionAsync`).
  - Kiểm tra `IdempotencyKey`: Nếu đã tồn tại đợt giữ hàng có cùng key với trạng thái `Active`, lập tức trả về `ReservationId` cũ (đảm bảo idempotent khi retry).
  - Kiểm tra điều kiện tồn: Nếu bất kỳ sản phẩm nào có `AvailableQuantity < requested.quantity`, transaction bị `RollbackAsync`, trả về `Success = false` và mã lỗi `INSUFFICIENT_STOCK`.
  - Nếu tất cả đủ hàng: Tăng `QuantityReserved += quantity`, ghi nhận bản ghi vào `InventoryReservations`, ghi lịch sử vào `StockTransactions` với loại `Reserve`, sau đó `CommitAsync`.

### 3.3. `ReleaseReservation` (Bù trừ / Rollback)
- **Mục đích**: Hoàn trả lượng hàng đã giữ về trạng thái có thể bán (`AvailableQuantity`).
- **Trường hợp sử dụng**:
  - Khi Order Service giữ kho thành công nhưng sau đó gặp lỗi khi lưu đơn hàng vào `order_db`.
  - Khi khách hàng hoặc hệ thống hủy đơn hàng.
- **Hành động**:
  - Tìm các bản ghi giữ hàng tương ứng với `reservation_id`.
  - Giảm `QuantityReserved -= quantity`.
  - Đánh dấu bản ghi `InventoryReservation.Status = Released`.
  - Ghi lịch sử `StockTransactions` với loại `Release`.

### 3.4. `CommitReservation`
- **Mục đích**: Chuyển trạng thái từ giữ hàng sang trừ hàng thực tế.
- **Hành động**:
  - Giảm đồng thời `QuantityInStock -= quantity` và `QuantityReserved -= quantity`.
  - Đánh dấu `InventoryReservation.Status = Committed`.
  - Ghi lịch sử `StockTransactions` với loại `Deduct`.

### 3.5. `GetStock`
- **Mục đích**: Tra cứu tức thì số lượng tồn kho của một sản phẩm qua gRPC.
- **Trả về**: `QuantityInStock`, `QuantityReserved`, `AvailableQuantity`.

---

## 4. Xử lý Lỗi & Timeout trên gRPC Client

Trong `Order.Application/GrpcClients/InventoryGrpcClient.cs`:
1. **Deadline / Timeout**: Mỗi lời gọi gRPC được thiết lập deadline 30 giây:
   ```csharp
   var deadline = DateTime.UtcNow.AddSeconds(30);
   ```
2. **Bắt ngoại lệ `RpcException`**:
   - Nếu Inventory Service bị tắt hoặc mạng không thông $\rightarrow$ mã trạng thái `StatusCode.Unavailable`.
   - Nếu quá thời gian phản hồi $\rightarrow$ mã trạng thái `StatusCode.DeadlineExceeded`.
   - Trong cả hai trường hợp, Order Service không bao giờ chấp nhận đơn hàng sai, mà ghi log lỗi và đánh dấu đơn hàng là `Rejected` kèm thông báo minh bạch cho người dùng.

