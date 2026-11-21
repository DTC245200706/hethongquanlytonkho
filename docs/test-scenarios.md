# Kịch bản Kiểm thử & Trình diễn Demo – MultiServiceInventory

Tài liệu này đặc tả chi tiết 7 kịch bản kiểm thử bắt buộc theo yêu cầu của học phần **Phát triển ứng dụng phân tán**, kèm dữ liệu mẫu và kết quả thực tế đã được kiểm chứng.

---

## Kịch bản 1: Tạo đơn hàng thành công khi đủ tồn kho

### Mục tiêu
Kiểm tra luồng tạo đơn hàng hợp lệ khi sản phẩm có sẵn đủ số lượng trong kho.

### Các bước thực hiện
1. Tra cứu tồn kho ban đầu của sản phẩm `LAPTOP-001` (ID: `11111111-0000-0000-0000-000000000001`):
   - `QuantityInStock`: 50
   - `QuantityReserved`: 0
   - `AvailableQuantity`: 50
2. Gửi request tạo đơn hàng tới Order Service:
   - **Method**: `POST`
   - **URL**: `http://localhost:5002/orders`
   - **Body**:
     ```json
     {
       "customerName": "Trần Văn Bình",
       "customerEmail": "binh.tran@gmail.com",
       "items": [
         {
           "productId": "11111111-0000-0000-0000-000000000001",
           "productName": "Laptop Dell Inspiron 15",
           "unitPrice": 15000000,
           "quantity": 2
         }
       ]
     }
     ```
3. Order Service gọi gRPC `ReserveStock` sang Inventory Service với số lượng = 2.
4. Inventory Service kiểm tra $50 \ge 2$, thực hiện giữ kho:
   - `QuantityReserved`: $0 + 2 = 2$
   - `AvailableQuantity`: $50 - 2 = 48$
   - Lưu bản ghi vào `InventoryReservations` và `StockTransactions`.
5. Order Service nhận kết quả `Success = true`, lưu đơn hàng với trạng thái `Accepted`.

### Kết quả mong đợi
- HTTP Status: `200 OK`.
- Response có `status: "Accepted"`.
- Tổng tiền: $30.000.000$ VND.
- Tra cứu lại tồn kho qua `GET http://localhost:5001/inventory/11111111-0000-0000-0000-000000000001`: `quantityReserved: 2`, `availableQuantity: 48`.

---

## Kịch bản 2: Tạo đơn hàng bị từ chối khi không đủ tồn kho

### Mục tiêu
Đảm bảo hệ thống không chấp nhận đơn hàng khi khách hàng đặt số lượng vượt quá số lượng có thể bán, và kho không bị trừ sai lệch.

### Các bước thực hiện
1. Kiểm tra tồn kho của `HEADPHONE-001` (ID: `11111111-0000-0000-0000-000000000005`):
   - `AvailableQuantity`: 15
2. Gửi request mua số lượng 20 chiếc (vượt quá 15):
   - **Method**: `POST`
   - **URL**: `http://localhost:5002/orders`
   - **Body**:
     ```json
     {
       "customerName": "Lê Thị Cúc",
       "customerEmail": "cuc.le@gmail.com",
       "items": [
         {
           "productId": "11111111-0000-0000-0000-000000000005",
           "productName": "Tai nghe Sony WH-1000XM5",
           "unitPrice": 8000000,
           "quantity": 20
         }
       ]
     }
     ```
3. Order Service gọi gRPC `ReserveStock`.
4. Inventory Service kiểm tra $15 < 20 \rightarrow$ Từ chối, rollback transaction, trả về `Success = false`, `ErrorCode = "INSUFFICIENT_STOCK"`.
5. Order Service cập nhật đơn hàng thành `Rejected`, ghi vết vào `order_db`.

### Kết quả mong đợi
- HTTP Status: `200 OK` (kèm trạng thái nghiệp vụ).
- Response: `status: "Rejected"`.
- Tồn kho của sản phẩm không thay đổi: `quantityInStock: 15`, `quantityReserved: 0`, `availableQuantity: 15`.
- Trên Web App: hiển thị thông báo toast màu đỏ và banner cảnh báo "Đơn hàng bị từ chối do không đủ tồn kho".

---

## Kịch bản 3: Nhiều đơn hàng mua cùng một sản phẩm đồng thời (Race Condition)

### Mục tiêu
Kiểm tra cơ chế an toàn phân tán khi nhiều request cùng đặt mua một sản phẩm tại cùng một thời điểm. Hệ thống phải đảm bảo không bao giờ bán vượt tồn (Over-selling).

### Các bước thực hiện
1. Sản phẩm `MONITOR-001` có `AvailableQuantity = 20`.
2. Tạo script gửi đồng thời 10 requests, mỗi request mua 3 sản phẩm (tổng nhu cầu: 30 sản phẩm, trong khi kho chỉ có 20).
3. Do cơ chế `SemaphoreSlim(1, 1)` và Database Transaction:
   - 6 request đầu tiên được giữ kho thành công ($6 \times 3 = 18$ chiếc). Tồn kho còn lại có thể bán = 2.
   - Request thứ 7 yêu cầu mua 3 chiếc $\rightarrow$ không đủ ($2 < 3$) $\rightarrow$ Bị từ chối (`Rejected`).
   - Các request tiếp theo (thứ 8, 9, 10) cũng bị từ chối (`Rejected`).

### Kết quả mong đợi
- Đúng 6 đơn hàng đạt trạng thái `Accepted`.
- 4 đơn hàng có trạng thái `Rejected`.
- Tồn kho cuối cùng: `QuantityInStock: 20`, `QuantityReserved: 18`, `AvailableQuantity: 2`. Tuyệt đối không bị âm hoặc vượt quá 20.

---

## Kịch bản 4: Inventory Service gặp sự cố (Service Down / Timeout)

### Mục tiêu
Kiểm tra khả năng chịu lỗi (fault-tolerance) của Order Service khi dịch vụ phụ thuộc không hoạt động.

### Các bước thực hiện
1. Tạm dừng container Inventory Service:
   ```bash
   docker stop inventory_service
   ```
2. Gửi request tạo đơn hàng tới Order Service:
   - **Method**: `POST`
   - **URL**: `http://localhost:5002/orders`
3. Order Service gửi gRPC call, bắt `RpcException` với mã `StatusCode.Unavailable` sau timeout.
4. Order Service xử lý an toàn: Đánh dấu đơn hàng là `Rejected`, không bao giờ đánh dấu `Accepted` sai trạng thái.

### Kết quả mong đợi
- Hệ thống không bị crash hoặc treo vô tận.
- Order Service trả về kết quả đơn hàng với `status: "Rejected"`.
- Khởi động lại `inventory_service` (`docker start inventory_service`), hệ thống tự động phục hồi hoạt động bình thường.

---

## Kịch bản 5: Tra cứu đơn hàng

### Mục tiêu
Kiểm tra API tra cứu thông tin chi tiết đơn hàng và các mặt hàng trong đơn.

### Các bước thực hiện
1. Gọi `GET http://localhost:5002/orders` $\rightarrow$ Nhận danh sách toàn bộ các đơn hàng đã tạo, sắp xếp mới nhất lên đầu.
2. Lấy `orderId` của một đơn hàng, gọi:
   - `GET http://localhost:5002/orders/{id}` $\rightarrow$ Trả về thông tin đơn hàng, khách hàng, tổng tiền, trạng thái.
   - `GET http://localhost:5002/orders/{id}/items` $\rightarrow$ Trả về danh sách chi tiết các mặt hàng trong đơn.

---

## Kịch bản 6: Tra cứu sản phẩm và quản lý tồn kho

### Mục tiêu
Kiểm tra các thao tác tra cứu, nhập kho (`Stock In`) và điều chỉnh kho (`Adjust Stock`).

### Các bước thực hiện
1. Gọi `GET http://localhost:5001/products` $\rightarrow$ Trả về 6 sản phẩm mẫu kèm số lượng tồn kho.
2. Gọi `POST http://localhost:5001/inventory/{productId}/stock-in`:
   - Nhập thêm 30 sản phẩm vào kho: `{"quantity": 30, "note": "Nhập lô mới"}`.
   - Tồn kho `QuantityInStock` tăng thêm 30.
3. Gọi `PUT http://localhost:5001/inventory/{productId}/adjust`:
   - Điều chỉnh số lượng tồn mới: `{"newQuantity": 75, "note": "Kiểm kê kho"}`.
   - Hệ thống cập nhật `QuantityInStock = 75` và tự động tính `diff` ghi vào `StockTransactions`.
4. Gọi `GET http://localhost:5001/api/transactions` $\rightarrow$ Thấy đầy đủ bản ghi lịch sử tương ứng.

---

## Kịch bản 7: Xử lý request trùng lặp (Idempotency Key)

### Mục tiêu
Đảm bảo khi client bị mất mạng và retry gửi lại cùng một yêu cầu, hệ thống không giữ hoặc trừ tồn kho hai lần.

### Các bước thực hiện
1. Gửi request tạo đơn với `idempotencyKey = "TEST-IDEMPOTENCY-KEY-001"`.
   - Inventory Service giữ 2 sản phẩm, tạo bản ghi `InventoryReservations` với key này.
   - Tồn kho bị giữ = 2.
2. Gửi lại chính xác request trên với cùng `idempotencyKey = "TEST-IDEMPOTENCY-KEY-001"`.
3. Inventory Service phát hiện key đã tồn tại và đang `Active`, lập tức trả về `ReservationId` cũ.

### Kết quả mong đợi
- Lượng hàng bị giữ trong kho vẫn giữ nguyên là 2, không bị tăng thành 4.
- Đảm bảo tính nhất quán tuyệt đối khi mạng chập chờn.

