# Tài liệu REST API – MultiServiceInventory

Tất cả các REST API sử dụng định dạng JSON, hỗ trợ chuẩn Minimal API trong ASP.NET Core (.NET 10). Các route hỗ trợ cả tiền tố `/api/...` và route trực tiếp để thuận tiện cho cả web client và các công cụ kiểm thử (Postman, cURL).

---

## 1. Order Service API (Port: 5002)

Base URL: `http://localhost:5002`

### 1.1. Tạo đơn hàng mới
- **Endpoint**: `POST /orders` (hoặc `POST /api/orders`)
- **Mô tả**: Tiếp nhận yêu cầu mua hàng, gọi Inventory Service qua gRPC để kiểm tra và giữ kho. Nếu đủ hàng $\rightarrow$ trả về trạng thái `Accepted`; nếu không đủ hàng $\rightarrow$ trả về trạng thái `Rejected` mà không trừ kho.
- **Request Body**:
```json
{
  "customerName": "Nguyễn Văn A",
  "customerEmail": "nguyenvana@example.com",
  "idempotencyKey": "a4d3f5e0-1234-5678-abcd-ef0123456789",
  "items": [
    {
      "productId": "11111111-0000-0000-0000-000000000001",
      "productName": "Laptop Dell Inspiron 15",
      "unitPrice": 15000000,
      "quantity": 1
    },
    {
      "productId": "11111111-0000-0000-0000-000000000002",
      "productName": "Chuột không dây Logitech",
      "unitPrice": 350000,
      "quantity": 2
    }
  ]
}
```
- **Response thành công (HTTP 200 OK - Accepted)**:
```json
{
  "orderId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "orderCode": "ORD-20261121073000-1234",
  "customerName": "Nguyễn Văn A",
  "customerEmail": "nguyenvana@example.com",
  "totalAmount": 15700000,
  "status": "Accepted",
  "createdAt": "2026-11-21T07:30:00Z",
  "items": [
    {
      "orderItemId": "8fa85f64-5717-4562-b3fc-2c963f66afa7",
      "productId": "11111111-0000-0000-0000-000000000001",
      "productName": "Laptop Dell Inspiron 15",
      "unitPrice": 15000000,
      "quantity": 1,
      "subtotal": 15000000
    },
    {
      "orderItemId": "8fa85f64-5717-4562-b3fc-2c963f66afa8",
      "productId": "11111111-0000-0000-0000-000000000002",
      "productName": "Chuột không dây Logitech",
      "unitPrice": 350000,
      "quantity": 2,
      "subtotal": 700000
    }
  ]
}
```
- **Response khi không đủ hàng (HTTP 200 OK - Rejected)**:
```json
{
  "orderId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "orderCode": "ORD-20261121073000-5678",
  "customerName": "Nguyễn Văn A",
  "customerEmail": "nguyenvana@example.com",
  "totalAmount": 1500000000,
  "status": "Rejected",
  "createdAt": "2026-11-21T07:30:00Z",
  "items": [...]
}
```

### 1.2. Lấy danh sách đơn hàng
- **Endpoint**: `GET /orders` (hoặc `GET /api/orders`)
- **Response (HTTP 200 OK)**:
```json
[
  {
    "orderId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "orderCode": "ORD-20261121073000-1234",
    "customerName": "Nguyễn Văn A",
    "customerEmail": "nguyenvana@example.com",
    "totalAmount": 15700000,
    "status": "Accepted",
    "createdAt": "2026-11-21T07:30:00Z",
    "items": [...]
  }
]
```

### 1.3. Lấy chi tiết đơn hàng
- **Endpoint**: `GET /orders/{id}` (hoặc `GET /api/orders/{id}`)
- **Response (HTTP 200 OK)**: Trả về đối tượng `OrderDto` chi tiết.
- **Response khi không tìm thấy (HTTP 404 Not Found)**:
```json
{
  "error": "Order not found"
}
```

### 1.4. Lấy danh sách mặt hàng của đơn hàng
- **Endpoint**: `GET /orders/{id}/items` (hoặc `GET /api/orders/{id}/items`)
- **Response (HTTP 200 OK)**: Danh sách mảng `OrderItemDto[]`.

### 1.5. Health Check
- **Endpoint**: `GET /health`
- **Response (HTTP 200 OK)**:
```json
{
  "status": "Healthy",
  "service": "OrderService"
}
```

---

## 2. Inventory Service API (Port: 5001)

Base URL: `http://localhost:5001`

### 2.1. Lấy danh sách sản phẩm
- **Endpoint**: `GET /products` (hoặc `GET /api/products`)
- **Response (HTTP 200 OK)**:
```json
[
  {
    "productId": "11111111-0000-0000-0000-000000000001",
    "productCode": "LAPTOP-001",
    "productName": "Laptop Dell Inspiron 15",
    "description": "Laptop Dell Inspiron 15 inch",
    "unitPrice": 15000000,
    "quantityInStock": 50,
    "quantityReserved": 0,
    "availableQuantity": 50,
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
]
```

### 2.2. Lấy chi tiết một sản phẩm
- **Endpoint**: `GET /products/{id}` (hoặc `GET /api/products/{id}`)
- **Response (HTTP 200 OK)**: Trả về thông tin sản phẩm và số lượng tồn kho.

### 2.3. Thêm mới sản phẩm
- **Endpoint**: `POST /products` (hoặc `POST /api/products`)
- **Request Body**:
```json
{
  "productCode": "TABLET-001",
  "productName": "iPad Air M2",
  "description": "Apple iPad Air M2 11 inch",
  "unitPrice": 16900000,
  "initialQuantity": 25
}
```
- **Response (HTTP 201 Created)**: Trả về thông tin sản phẩm vừa tạo.

### 2.4. Cập nhật sản phẩm
- **Endpoint**: `PUT /products/{id}` (hoặc `PUT /api/products/{id}`)
- **Request Body**:
```json
{
  "productName": "iPad Air M2 128GB",
  "description": "Apple iPad Air M2 11 inch 128GB Wi-Fi",
  "unitPrice": 16500000
}
```
- **Response (HTTP 200 OK)**: Trả về thông tin sản phẩm sau cập nhật.

### 2.5. Xóa sản phẩm
- **Endpoint**: `DELETE /products/{id}` (hoặc `DELETE /api/products/{id}`)
- **Response (HTTP 204 No Content)**

### 2.6. Lấy toàn bộ thông tin tồn kho
- **Endpoint**: `GET /inventory` (hoặc `GET /api/inventory`)
- **Response (HTTP 200 OK)**:
```json
[
  {
    "productId": "11111111-0000-0000-0000-000000000001",
    "productCode": "LAPTOP-001",
    "productName": "Laptop Dell Inspiron 15",
    "quantityInStock": 50,
    "quantityReserved": 0,
    "availableQuantity": 50,
    "lastUpdatedAt": "2024-01-01T00:00:00Z"
  }
]
```

### 2.7. Lấy tồn kho của một sản phẩm
- **Endpoint**: `GET /inventory/{productId}` (hoặc `GET /api/inventory/{productId}`)
- **Response (HTTP 200 OK)**: Trả về thông tin tồn kho chi tiết của sản phẩm.

### 2.8. Nhập thêm hàng vào kho (Stock In)
- **Endpoint**: `POST /inventory/{productId}/stock-in`
- **Request Body**:
```json
{
  "quantity": 20,
  "note": "Nhập hàng từ kho tổng"
}
```
- **Response (HTTP 200 OK)**:
```json
{
  "productId": "11111111-0000-0000-0000-000000000001",
  "quantityInStock": 70,
  "quantityReserved": 0,
  "availableQuantity": 70,
  "lastUpdatedAt": "2026-11-21T07:35:00Z"
}
```

### 2.9. Điều chỉnh số lượng tồn kho (Adjust Stock)
- **Endpoint**: `PUT /inventory/{productId}/adjust`
- **Request Body**:
```json
{
  "newQuantity": 45,
  "note": "Kiểm kê định kỳ phát hiện hỏng 5 máy"
}
```
- **Response (HTTP 200 OK)**: Trả về trạng thái kho sau khi điều chỉnh.

### 2.10. Xem lịch sử giao dịch kho
- **Endpoint**: `GET /api/transactions`
- **Response (HTTP 200 OK)**: Danh sách 100 giao dịch kho gần nhất.

