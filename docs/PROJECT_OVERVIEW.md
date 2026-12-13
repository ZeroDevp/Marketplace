# Marketplace — Project Overview

> Tài liệu tổng quan dự án. Cập nhật lần gần nhất: 2026-12-13.

## 1. Mục tiêu

Xây dựng nền tảng thương mại điện tử đa người bán (multi-vendor marketplace). Customer có thể mua hàng từ nhiều cửa hàng trong cùng một lần checkout; mỗi Seller chỉ quản lý cửa hàng, sản phẩm và phần đơn hàng thuộc quyền sở hữu của mình. Admin quản trị nền tảng và phê duyệt hồ sơ đăng ký Seller.

## 2. Phạm vi người dùng

- **Customer:** đăng ký, đăng nhập, duyệt sản phẩm, quản lý giỏ hàng, đặt hàng, thanh toán, theo dõi đơn và đánh giá sản phẩm đủ điều kiện.
- **Seller:** chỉ được bán hàng sau khi hồ sơ được Admin phê duyệt; quản lý Store, Product và SellerOrder của mình.
- **Admin:** quản trị người dùng, xét duyệt Seller Application và vận hành các chức năng quản trị khác.

Role chuẩn trong hệ thống: `customer`, `seller`, `admin` (lowercase).

## 3. Công nghệ đã thống nhất

| Lớp | Công nghệ |
|---|---|
| Frontend | Next.js, TypeScript, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JWT Access Token + opaque Refresh Token |
| Password hashing | bcryptjs |
| Validation | Zod |
| Security middleware | Helmet, CORS, express-rate-limit |
| Cache dự kiến | Redis (chưa triển khai) |

Đã chọn MongoDB + Mongoose. MySQL + Prisma không thuộc kiến trúc hiện tại.

## 4. Trạng thái tại 2026-12-13

### Đã triển khai / đã xác nhận

- Backend Express và kết nối MongoDB/Mongoose.
- User Model và RefreshSession Model.
- Authentication backend: register, login, refresh, logout.
- JWT Access Token 15 phút; Refresh Token opaque 48 bytes, session 7 ngày.
- Refresh rotation, reuse detection, thu hồi session, logout và kiểm tra tài khoản bị khóa.
- Error middleware, CORS/Cookie, Rate Limit và các phần rà soát bảo mật liên quan đã được người phát triển xác nhận đã kiểm tra.
- Sáu kiểm thử bảo mật Authentication đã được báo cáo thành công: rotation, reuse detection, revoke sessions on reuse, expired refresh token, logout revocation, blocked account refresh denial.

### Đã thống nhất / thiết kế, chưa đồng nghĩa đã lập trình

- Seller Registration & Approval.
- Store, Category, Product, Cart, Order, SellerOrder, Payment, Review, Notification.
- Quy trình một Customer Order được chia thành các SellerOrder theo Store.
- UI Customer theo hướng Modern Minimal.

### Chưa xác nhận hoàn thành

- Authentication Frontend, Auth Context và frontend role guards.
- Seller Approval end-to-end.
- Các nghiệp vụ Store, Product, Cart, Checkout, Order, Payment, Review và Notification.

## 5. Nguyên tắc dự án

1. Backend là nguồn quyết định cuối cùng cho authentication, authorization, ownership và business rules.
2. Không tin các giá trị nhạy cảm do Client gửi như role, giá, tổng tiền hoặc trạng thái thanh toán.
3. Seller chỉ thao tác trên dữ liệu thuộc Store của mình.
4. Dữ liệu lịch sử đơn hàng phải lưu snapshot tại thời điểm mua.
5. Chỉ đánh giá sản phẩm khi đáp ứng điều kiện mua hàng và giao hàng thành công.
6. Không đánh dấu chức năng là Completed chỉ vì đã viết code; cần kiểm thử và xác nhận.

## 6. Cách sử dụng tài liệu

Đọc `ARCHITECTURE.md` và `BUSINESS_RULES.md` trước khi thiết kế chức năng. Đối chiếu `DATABASE_SCHEMA.md` và `API_SPECIFICATION.md` trước khi tạo Model/API. Cập nhật `CHANGELOG.md` sau mỗi thay đổi có ảnh hưởng kiến trúc, schema, API hoặc bảo mật.
