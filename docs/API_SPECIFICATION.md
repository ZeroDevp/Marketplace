# API Specification

> Tài liệu hợp đồng API ở mức hiện trạng và định hướng. Endpoint cụ thể phải được đối chiếu với route file thực tế trước khi Client tích hợp.

## 1. Quy ước chung

- Base URL phát triển đã dùng: `http://localhost:5000`.
- Prefix API: `/api`.
- Request/response body: JSON, trừ upload file nếu có đặc tả riêng.
- API cần xác thực nhận `Authorization: Bearer <accessToken>`.
- Refresh Token được gửi bằng cookie `refreshToken`; Client phải bật gửi credentials.
- Response thành công hiện dùng `success: true`; lỗi dùng `success: false`.
- Không trả password, raw Refresh Token trong JSON, secret hoặc dữ liệu nội bộ.

## 2. Authentication API hiện có

Các route được mount trong `app.js` dưới `/api/auth`. Tên path/method cuối cùng phải được xác nhận từ `server/src/modules/auth/auth.route.js`.

| Chức năng | Path dự kiến theo module | Auth | Ghi chú |
|---|---|---|---|
| Register | `/api/auth/register` | Không | Rate limit được gắn tại app |
| Login | `/api/auth/login` | Không | Trả User an toàn + Access Token; đặt Refresh Cookie |
| Refresh | `/api/auth/refresh` | Refresh Cookie | Rotate Refresh Token; trả Access Token mới |
| Logout | `/api/auth/logout` | Refresh Cookie | Thu hồi session hiện tại và clear cookie |

### 2.1. Register

Request fields đã thể hiện trong service/validation: `fullName`, `email`, `password`.

Response thành công đã được triển khai theo dạng:

```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "id": "<userId>",
    "fullName": "<fullName>",
    "email": "<email>",
    "role": "customer"
  }
}
```

Email trùng: HTTP 409. Validation error: HTTP 400.

### 2.2. Login

Request fields: `email`, `password`.

Response thành công (Refresh Token nằm trong HttpOnly Cookie, không nằm trong JSON):

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "<userId>",
      "fullName": "<fullName>",
      "email": "<email>",
      "role": "customer"
    },
    "accessToken": "<accessToken>"
  }
}
```

Invalid credentials: HTTP 401. Blocked account: HTTP 403.

### 2.3. Refresh

- Client gửi cookie `refreshToken`.
- Backend kiểm tra session, trạng thái User và thời hạn.
- Refresh thành công: rotate cookie và trả `data.accessToken`.
- Refresh token hết hạn/không hợp lệ/reuse: HTTP 401 và clear cookie.
- Tài khoản bị khóa: HTTP 403 và clear cookie.

### 2.4. Logout

- Thu hồi RefreshSession tương ứng nếu cookie hợp lệ.
- Clear cookie với cùng các thuộc tính path/security/sameSite.
- Response thành công hiện dùng `success: true`, `message: "Logout successful"`.

### 2.5. Current User và API kiểm thử RBAC (đã triển khai theo xác nhận)

| Method | Path | Auth / Role | Kết quả thành công |
|---|---|---|---|
| GET | `/api/users/me` | Bearer, active User | 200, data: id, fullName, email, role |
| GET | `/api/users/customer` | Bearer, customer | 200, Welcome Customer |
| GET | `/api/users/seller` | Bearer, seller | 200, Welcome Seller |
| GET | `/api/users/admin` | Bearer, admin | 200, Welcome Admin |

- Thiếu/sai/hết hạn Access Token hoặc User không active: 401; role không phù hợp: 403.
- RBAC Admin/Customer được người phát triển xác nhận thành công. Positive case Seller chưa xác nhận trên tài khoản Seller hợp lệ.
- Các endpoint role là API kiểm thử, không phải dữ liệu dashboard nghiệp vụ chính thức. Giữ hoặc bỏ theo quyết định dọn dẹp; có thể dùng lại để kiểm thử Seller.

## 3. Các endpoint hạ tầng hiện có

| Method | Path | Mục đích |
|---|---|---|
| GET | `/api/health` | Health response; hiện message/database field theo code đã cung cấp |

Lưu ý: field `database: "connected"` trong health response từng được hardcode. Cần đảm bảo health check phản ánh trạng thái kết nối thật trước Production.

## 4. API nghiệp vụ dự kiến — chưa triển khai/xác nhận

Các nhóm dưới đây là kế hoạch, không phải endpoint đã tồn tại:

| Module | API cần thiết ở mức chức năng |
|---|---|
| Seller Applications | Customer tạo/xem hồ sơ; Admin xem danh sách/chi tiết và approve/reject |
| Stores | Seller xem/cập nhật Store của mình; public xem Store hợp lệ |
| Categories | Public đọc; Admin quản trị |
| Products | Public đọc; Seller CRUD sản phẩm thuộc Store; Admin quản trị/kiểm duyệt |
| Carts | Customer đọc/thêm/sửa/xóa cart item |
| Checkout/Orders | Customer checkout, xem Order; Seller xem SellerOrder của Store mình |
| Payments | Tạo payment attempt, xác minh callback/webhook, xem trạng thái |
| Reviews | Customer đủ điều kiện tạo/xem review |
| Notifications | Người dùng xem/đánh dấu đã đọc thông báo của mình |

### 4.1. Seller Application — contract đề xuất (chưa duyệt/chưa triển khai)

| Method | Path | Quyền |
|---|---|---|
| POST | `/api/seller-applications` | Customer active, tự nộp |
| GET | `/api/seller-applications/mine` | Customer/Seller, chỉ hồ sơ bản thân |
| GET | `/api/admin/seller-applications` | Admin, list có pagination/filter status |
| GET | `/api/admin/seller-applications/:id` | Admin |
| POST | `/api/admin/seller-applications/:id/approve` | Admin |
| POST | `/api/admin/seller-applications/:id/reject` | Admin; reason bắt buộc |

Dự kiến 201 cho nộp thành công; 200 cho đọc/xét duyệt; 400 validation/ObjectId; 401 auth; 403 sai role; 404 hồ sơ không tồn tại; 409 trùng hồ sơ hoặc không còn pending. Request submit dự kiến chỉ cho storeName, storeDescription, contactPhone; review lấy danh tính Admin từ req.user. Chi tiết Zod/response/pagination và đường dẫn phải được duyệt trước khi tạo routes.

## 5. API contract requirements

Trước khi triển khai mỗi module, bổ sung vào tài liệu:

- HTTP method và path chính xác.
- Authentication/Role/ownership requirement.
- Zod request schema và params/query.
- Response success/error mẫu.
- Status code.
- Pagination/filter/sort nếu có.
- Idempotency và transaction behavior nếu liên quan.

Không suy đoán endpoint từ tên chức năng; route file là nguồn xác nhận cuối cùng.
