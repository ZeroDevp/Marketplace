# Architecture

> Kiến trúc mục tiêu và cấu trúc hiện trạng. Cập nhật: 2026-12-28.

## 1. Tổng quan

Dự án sử dụng mô hình **Modular Monolith + MVC** ở Backend. Frontend và Backend tách thành hai ứng dụng; Backend cung cấp REST API.

```text
client (Next.js + TypeScript + Tailwind)
          | HTTPS / JSON / HttpOnly Cookie
          v
server (Node.js + Express)
  routes -> middleware -> controller -> service -> model
          |
          v
MongoDB (Mongoose)
```

## 2. Quyết định công nghệ

- Frontend: Next.js, TypeScript, Tailwind CSS.
- Backend: Node.js, Express.js.
- Database: MongoDB, Mongoose.
- Validation: Zod.
- Password hashing: bcryptjs.
- Access Token: JWT HS256, 15 phút.
- Refresh Token: opaque random token, lưu hash trong MongoDB và gửi qua HttpOnly Cookie.
- Redis: có thể bổ sung ở giai đoạn sau; hiện chưa triển khai.

Không chuyển sang MySQL/Prisma nếu chưa có quyết định kiến trúc mới được ghi nhận.

## 3. Backend layering

- **Routes:** khai báo endpoint và middleware áp dụng.
- **Middlewares:** authentication, authorization, ownership, validation và error handling.
- **Controllers:** nhận request, gọi service, định dạng response; tránh chứa business logic phức tạp.
- **Services:** xử lý nghiệp vụ và phối hợp nhiều Model.
- **Models:** định nghĩa Mongoose schema, index và quan hệ tham chiếu.
- **Utils:** hàm dùng chung như token và cookie.
- **Config:** cấu hình kết nối và hạ tầng.

Cấu trúc đang có theo các file đã được cung cấp:

```text
server/src/
├── config/database.js
├── models/User.js
├── models/RefreshSession.js
├── modules/auth/
│   ├── auth.controller.js
│   ├── auth.service.js
│   ├── auth.route.js
│   └── auth.validation.js
├── modules/users/
├── middlewares/
│   ├── auth.middleware.js
│   ├── role.middleware.js
│   └── error.middleware.js
├── utils/
│   ├── token.js
│   └── cookie.js
├── routes/product.routes.js
├── app.js
└── server.js
```

Các module nghiệp vụ khác sẽ được bổ sung theo cùng quy ước khi triển khai; không tạo sẵn mọi module nếu chưa cần.

## 4. Frontend architecture

Cấu trúc đã hướng dẫn triển khai và được kiểm thử protected routes/RBAC theo xác nhận người phát triển:

```text
client/src/
├── app/
│   ├── layout.tsx                  # Root Layout chứa AuthProvider
│   ├── login/page.tsx
│   └── (protected)/
│       ├── layout.tsx              # RequireAuth
│       ├── account/
│       │   ├── page.tsx            # Server wrapper; instant = false nếu cần
│       │   └── account-client.tsx
│       ├── customer/               # layout giới hạn role customer
│       ├── seller/                 # layout giới hạn role seller
│       └── admin/                  # layout giới hạn role admin
├── features/auth/
│   ├── auth.context.tsx
│   └── require-auth.tsx
├── services/
│   ├── api.ts
│   ├── auth.service.ts
│   └── token.service.ts
├── store/
└── types/
```

- Root Layout giữ là Server Component; AuthProvider là Client Component.
- Access Token trong memory; Refresh Token trong HttpOnly Cookie.
- Protected API Client dùng `requiresAuth: true` trong trình duyệt sau khi AuthProvider khởi tạo; public API không tự refresh.
- RequireAuth chờ trạng thái loading; khách chưa đăng nhập chuyển /login; sai role hiển thị 403. 403 trên giao diện không nhất thiết là HTTP 403 của document HTML. Express phải xác thực/authorize độc lập.
- Không dùng Client Guard để bảo vệ dữ liệu nhạy cảm trong Server Component. Dữ liệu nghiệp vụ phải lấy qua API bảo vệ ở Backend.
- Test routes/UI tạm thời sẽ được dọn; giữ các trang tài khoản/dashboard khung và lớp bảo vệ.

## 5. Authentication request flow

1. Client gửi Access Token trong `Authorization: Bearer <token>` khi gọi API cần xác thực.
2. `authenticate` xác minh JWT.
3. Backend truy vấn User để xác nhận tài khoản còn tồn tại và đang active.
4. Backend lấy Role hiện tại từ Database và gắn thông tin an toàn vào `req.user`.
5. Authorization/ownership middleware tiếp tục kiểm tra quyền phù hợp với endpoint.

Khi protected GET nhận 401, Client dùng single-flight refresh với cookie credentials rồi retry tối đa một lần. Không refresh khi 403 hoặc public/auth endpoint. Các thao tác ghi chỉ bật retry sau khi xác nhận backend từ chối 401 trước side effect. Token/service version ngăn request cũ retry bằng phiên mới. Logout chặn refresh mới, chờ login/refresh đang chạy rồi gọi API logout; giới hạn hiện tại là cùng một tab.

Phase 3 dự kiến bổ sung module Seller Application theo routes → middleware → controller → service → models. Approval cần transaction thống nhất application, role và Store theo policy đã chốt. Chưa tạo module/Model mới.

## 6. Database topology

MongoDB local trên Windows, database `marketplace_db`, replica set `rs0` đã được khởi tạo và node local được xác nhận PRIMARY trong quá trình thiết lập.

URI phát triển đã dùng:

```env
MONGO_URI=mongodb://127.0.0.1:27017/marketplace_db?replicaSet=rs0
```

## 7. Environment configuration

Các biến đã xuất hiện trong cấu hình phát triển:

```env
MONGO_URI=...
ACCESS_TOKEN_SECRET=...
COOKIE_SECURE=false
CLIENT_URL=http://localhost:3000
```

Không commit `.env`. Production phải dùng HTTPS, secret mạnh riêng cho môi trường và `COOKIE_SECURE=true`. Nếu frontend/backend triển khai khác site, phải đánh giá lại SameSite, CORS và CSRF trước khi phát hành.

## 8. Quy tắc thay đổi kiến trúc

Mọi thay đổi công nghệ, luồng xác thực, cấu trúc module hoặc ranh giới dữ liệu cần:

1. Nêu lý do và tác động.
2. Kiểm tra code hiện tại trước khi sửa.
3. Cập nhật tài liệu liên quan.
4. Cập nhật `CHANGELOG.md`.
5. Kiểm thử các luồng bị ảnh hưởng.
