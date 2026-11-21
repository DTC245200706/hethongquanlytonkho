# Hướng dẫn Triển khai & Vận hành – MultiServiceInventory

Tài liệu này cung cấp hướng dẫn từng bước để triển khai và chạy hệ thống bằng **Docker Compose** hoặc chạy **từng service độc lập trên môi trường phát triển (Local Development)**.

---

## 1. Yêu cầu Môi trường

- **Hệ điều hành**: Windows 10/11, macOS hoặc Linux.
- **Docker**: Docker Engine 24+ và Docker Compose (hoặc Docker Desktop).
- **.NET SDK** (nếu chạy local không qua Docker): .NET 10.0 SDK trở lên.
- **Node.js** (nếu chạy web client local): Node.js 18+ và npm.
- **PostgreSQL** (nếu chạy local không qua Docker): PostgreSQL 16.

---

## 2. Triển khai Toàn bộ bằng Docker Compose (Khuyến nghị)

Chỉ với một câu lệnh duy nhất, toàn bộ hệ thống gồm 2 cơ sở dữ liệu PostgreSQL, 2 microservices backend và giao diện web frontend sẽ được khởi động tự động.

### Bước 1: Chuẩn bị file cấu hình môi trường
Di chuyển vào thư mục dự án:
```bash
cd d:\BaiTapLonUDPTPT\MultiServiceInventory
```

Kiểm tra file `.env` (hoặc tạo từ `.env.example` nếu chưa có):
```bash
cp .env.example .env
```

Nội dung `.env`:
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

### Bước 2: Khởi động hệ thống bằng Docker Compose
Chạy lệnh:
```bash
docker compose up --build
```
*(Nếu sử dụng Docker Compose v1 độc lập: `docker-compose up --build`)*

### Bước 3: Kiểm tra trạng thái các container
Sau khi hoàn tất khởi động:
```bash
docker compose ps
```

Các container hoạt động:
| Tên Container | Dịch vụ | Cổng ánh xạ ra máy host | Trạng thái |
|---|---|---|---|
| `inventory_postgres` | PostgreSQL cho Inventory DB | `localhost:5433` | Healthy |
| `order_postgres` | PostgreSQL cho Order DB | `localhost:5434` | Healthy |
| `inventory_service` | Inventory REST + gRPC Server | `localhost:5001` (REST), `5003` (gRPC) | Up |
| `order_service` | Order REST + gRPC Client | `localhost:5002` (REST) | Up |
| `inventory_webapp` | Web Client (React + Nginx) | `localhost:3000` | Up |

### Bước 4: Truy cập ứng dụng
- **Giao diện Dashboard Quản trị**: Mở trình duyệt tại [http://localhost:3000](http://localhost:3000)
- **Inventory Service REST API**: [http://localhost:5001/products](http://localhost:5001/products)
- **Order Service REST API**: [http://localhost:5002/orders](http://localhost:5002/orders)
- **Inventory Service Health Check**: [http://localhost:5001/health](http://localhost:5001/health)
- **Order Service Health Check**: [http://localhost:5002/health](http://localhost:5002/health)

### Bước 5: Dừng hệ thống
```bash
docker compose down
# Hoặc xóa cả volume dữ liệu nếu muốn làm mới hoàn toàn:
docker compose down -v
```

---

## 3. Chạy Từng Service Độc lập (Local Development)

Nếu muốn debug hoặc chạy trực tiếp từng thành phần trên máy tính:

### 3.1. Khởi động 2 cơ sở dữ liệu PostgreSQL
Có thể dùng Docker chỉ để chạy 2 database:
```bash
docker run -d --name local-inventory-db -p 5433:5432 -e POSTGRES_DB=inventory_db -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres123 postgres:16-alpine
docker run -d --name local-order-db -p 5434:5432 -e POSTGRES_DB=order_db -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres123 postgres:16-alpine
```

### 3.2. Chạy Inventory Service
Mở một cửa sổ Terminal:
```bash
cd d:\BaiTapLonUDPTPT\MultiServiceInventory\src\InventoryService\Inventory.Api
dotnet run
```
Service sẽ lắng nghe trên cổng `5001` (HTTP REST) và `5003` (gRPC HTTP/2).

### 3.3. Chạy Order Service
Mở cửa sổ Terminal thứ hai:
```bash
cd d:\BaiTapLonUDPTPT\MultiServiceInventory\src\OrderService\Order.Api
dotnet run
```
Service sẽ lắng nghe trên cổng `5002` (HTTP REST) và kết nối tới gRPC tại `http://localhost:5003`.

### 3.4. Chạy Web Client
Mở cửa sổ Terminal thứ ba:
```bash
cd d:\BaiTapLonUDPTPT\MultiServiceInventory\client\webapp
npm run dev
```
Trình duyệt sẽ mở tại `http://localhost:5173` (hoặc cổng hiển thị trên console).

---

## 4. Khắc phục Sự cố Thường gặp

1. **Lỗi cổng bị chiếm dụng (Port already in use)**:
   - Kiểm tra xem cổng 5433, 5434, 5001, 5002, 5003 hoặc 3000 có bị ứng dụng khác chiếm giữ không bằng lệnh:
     ```powershell
     Get-NetTCPConnection -LocalPort 5001,5002,5003,3000,5433,5434 -ErrorAction SilentlyContinue
     ```
2. **Lỗi kết nối cơ sở dữ liệu**:
   - `inventory-service` và `order-service` đã được thiết lập `healthcheck` chờ Postgres sẵn sàng trước khi kết nối. Nếu gặp sự cố, kiểm tra log:
     ```bash
     docker compose logs inventory-service
     docker compose logs order-service
     ```
3. **Lỗi giao tiếp gRPC**:
   - Trong môi trường Docker Network, Order Service kết nối tới gRPC của Inventory Service bằng hostname `http://inventory-service:5003`. Không dùng `localhost` trong container network.

