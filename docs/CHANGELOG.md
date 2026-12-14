# Changelog

Các thay đổi đáng kể về kiến trúc, nghiệp vụ, schema, API và bảo mật được ghi tại đây. Không dùng file này thay cho Git history.

# 2026-12-14 – Authentication Frontend: Single-flight Refresh

## 1. Công việc hoàn thành

- Rà soát luồng Authentication Frontend thông qua các file:
  - `client/src/services/api.ts`
  - `client/src/services/token.service.ts`
  - `client/src/services/auth.service.ts`
- Xác nhận Access Token được lưu trong memory thông qua `tokenService`.
- Xác nhận API request sử dụng `credentials: "include"` để gửi và nhận HttpOnly Cookie.
- Kiểm tra cơ chế Single-flight trong hàm `refresh()`:
  - Sử dụng biến `refreshPromise` để chia sẻ Promise giữa các lần gọi đồng thời.
  - Chỉ thực hiện một request Refresh khi có nhiều lời gọi cùng lúc.
  - Reset `refreshPromise` sau khi hoàn tất thông qua `.finally()`.
- Thống nhất hướng triển khai đăng nhập trực tiếp trên Website Marketplace thay vì thao tác đăng nhập bằng Postman.

## 2. Kiểm thử và kết quả

### Single-flight Refresh

Thực hiện gọi `refresh()` đồng thời 5 lần bằng `Promise.all()`.

Kết quả:

```json
{
  "totalCalls": 5,
  "uniqueTokens": 1,
  "singleFlight": "PASSED"
}
```

Kiểm tra thêm trên DevTools → Network:

- Chỉ có 1 request `POST /api/auth/refresh`.
- 5 lần gọi nhận cùng một Access Token.
- Kiểm thử hoàn thành thành công.

**Kết luận:** Cơ chế Single-flight Refresh hoạt động đúng trong cùng một tab trình duyệt.

## 3. Quyết định kỹ thuật

- Tiếp tục sử dụng JWT Access Token kết hợp Refresh Token qua HttpOnly Cookie.
- Access Token được lưu trong memory, không lưu trực tiếp vào localStorage.
- Tiếp tục sử dụng cơ chế Single-flight để tránh nhiều request Refresh đồng thời trong cùng một JavaScript runtime.
- Triển khai giao diện Login trên Website để phục vụ luồng xác thực thực tế.
- Tiếp tục phát triển theo hướng từng file, kiểm tra code hiện tại và giải thích từng phần trước khi chỉnh sửa.

## 4. Các file

Các file được rà soát hoặc sử dụng trong quá trình làm việc:

- `client/src/services/api.ts`
- `client/src/services/token.service.ts`
- `client/src/services/auth.service.ts`

Chưa xác nhận đầy đủ danh sách file được chỉnh sửa trong phiên làm việc này.

## 5. Công việc còn lại

- Hoàn thiện và kiểm tra trang Login tại `client/src/app/login/page.tsx`.
- Xây dựng Auth Context để quản lý trạng thái đăng nhập toàn ứng dụng.
- Triển khai `getMe()` để lấy thông tin người dùng khi tải lại trang.
- Triển khai bảo vệ Route theo trạng thái đăng nhập và vai trò `customer`, `seller`, `admin`.
- Hoàn thiện chức năng Logout và xử lý trường hợp Logout trong lúc Refresh đang diễn ra.
- Kiểm tra thêm hành vi xác thực giữa nhiều tab trình duyệt.

## 6. Kế hoạch tiếp theo

1. Kiểm tra và hoàn thiện trang Login.
2. Kiểm tra API Login và HttpOnly Cookie trên trình duyệt.
3. Xây dựng Auth Context.
4. Triển khai `getMe()` và khôi phục trạng thái đăng nhập.
5. Hoàn thiện Authentication Frontend trước khi chuyển sang Seller Registration & Approval.

[2026-12-13]

# Completed

Tiếp tục rà soát và củng cố phần Authentication của Marketplace.

Kiểm tra server/src/middlewares/auth.middleware.js.

Kiểm tra server/src/utils/token.js.

Tổng hợp và thống nhất các quyết định kiến trúc, nghiệp vụ và bảo mật của dự án.

Xây dựng bộ tài liệu nền tảng cho Marketplace gồm 9 tài liệu Markdown:

PROJECT_OVERVIEW.md

ARCHITECTURE.md

BUSINESS_RULES.md

DATABASE_SCHEMA.md

API_SPECIFICATION.md

AUTHENTICATION.md

SECURITY_CHECKLIST.md

DEVELOPMENT_ROADMAP.md

CHANGELOG.md

# Verified

Các phần Authentication và bảo mật đã được rà soát theo xác nhận của người phát triển.

Các kiểm thử bảo mật Refresh Token hết hạn, Logout và Blocked Account đã thực hiện thành công trong giai đoạn trước.

# Decisions

Tiếp tục sử dụng MongoDB + Mongoose.

Giữ kiến trúc Modular Monolith.

Sử dụng JWT Access Token kết hợp Refresh Token lưu trong HttpOnly Cookie.

Ghi toàn bộ nhật ký phát triển theo ngày trực tiếp trong docs/CHANGELOG.md.

Không tạo thư mục docs/logs/ hoặc các file log riêng.

# Pending

Chưa triển khai Authentication Frontend.

Chưa triển khai Auth Context và Role-Based Access Control.

Chưa triển khai Seller Registration & Approval.

Next Steps

Xây dựng API Client tại client/src/services/api.ts.

Xây dựng Auth Service tại client/src/services/auth.service.ts.

Xử lý Access Token và cơ chế tự động Refresh Token.

Xử lý Single-flight Refresh để tránh gửi nhiều yêu cầu Refresh Token đồng thời.

Triển khai Auth Context và phân quyền người dùng.

## Quy tắc cập nhật changelog

Mỗi entry mới nên ghi:

- Ngày.
- Phạm vi thay đổi.
- Quyết định hoặc lý do.
- File/Model/API bị ảnh hưởng.
- Migration hoặc thay đổi dữ liệu cần lưu ý.
- Test đã chạy và kết quả.

Không sửa lịch sử cũ để che khuất thay đổi; bổ sung entry mới khi có quyết định mới.
