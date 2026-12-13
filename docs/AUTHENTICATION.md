# Authentication

> Mô tả luồng Authentication hiện tại. Cập nhật: 2026-12-13.

## 1. Mô hình token

### Access Token

- JWT ký bằng HS256.
- Thời hạn: `15m`.
- Payload hiện tại: `sub` là User ObjectId dạng string.
- Issuer: `marketplace-api`.
- Audience: `marketplace-client`.
- Gửi trong header `Authorization: Bearer <token>`.
- Frontend giữ trong memory; không lưu localStorage.

### Refresh Token

- Opaque token tạo bằng `crypto.randomBytes(48).toString("hex")`.
- Không phải JWT.
- Database chỉ lưu SHA-256 hash.
- Session expiry: 7 ngày.
- Client nhận qua cookie `refreshToken` với `HttpOnly`.
- Cookie path: `/api/auth`; `secure` lấy từ `COOKIE_SECURE`; `sameSite: strict` theo cấu hình hiện tại.

## 2. Login flow

1. Client gửi email/password.
2. Backend tìm User và chọn thêm password hash.
3. bcrypt so sánh mật khẩu.
4. Từ chối credentials không hợp lệ hoặc tài khoản không active.
5. Tạo RefreshSession lưu token hash và expiry.
6. Tạo Access Token.
7. Trả User fields an toàn + Access Token trong JSON; đặt Refresh Token trong HttpOnly Cookie.

## 3. Access-protected request flow

1. Client gửi Bearer Access Token.
2. `authenticate` kiểm tra header và verify JWT với issuer/audience/HS256.
3. Backend tìm User theo `sub`.
4. Từ chối nếu User không tồn tại hoặc `status !== "active"`.
5. Lấy Role mới nhất từ Database và gắn `req.user` gồm `id`, `email`, `role`.
6. Middleware authorization/ownership tiếp tục kiểm tra quyền endpoint.

## 4. Refresh flow

1. Client gửi request refresh với cookie credentials.
2. Backend hash raw Refresh Token và tìm RefreshSession.
3. Kiểm tra token có tồn tại, chưa revoke, chưa hết hạn và User còn active.
4. Thu hồi token cũ và tạo token mới trong MongoDB transaction.
5. Trả Access Token mới và set Refresh Cookie mới.

### Reuse detection

Nếu token đã revoke bị gửi lại, service hiện tại thu hồi tất cả RefreshSession còn hoạt động của User. Đây là chính sách đã được kiểm thử thành công.

### Concurrency

Client phải triển khai single-flight refresh: nhiều API cùng nhận lỗi do Access Token hết hạn chỉ được kích hoạt một refresh request tại một thời điểm. Nếu nhiều refresh đồng thời, một request có thể bị phát hiện như reuse và dẫn đến thu hồi các session.

## 5. Logout flow

- Backend hash Refresh Token trong cookie.
- Thu hồi session hiện tại nếu còn active.
- Clear cookie.
- Service có thể no-op khi không có token; controller nên truy cập cookie an toàn.

## 6. Error behavior đã được xác nhận trong test

| Tình huống | HTTP status |
|---|---:|
| Access Token thiếu/sai/hết hạn | 401 |
| Refresh Token hết hạn/không hợp lệ/reuse | 401 |
| Tài khoản bị khóa khi refresh | 403 |
| Tài khoản không active khi gọi protected API | 401 theo middleware hiện tại |

## 7. Frontend requirements (chưa triển khai)

- Giữ Access Token trong memory.
- Không lưu Access Token hoặc Refresh Token vào localStorage/sessionStorage.
- Dùng `credentials: "include"` hoặc cấu hình tương đương khi gọi refresh/logout.
- Tạo single-flight refresh để tránh refresh đồng thời.
- Nếu refresh thất bại, xóa auth state phía Client và yêu cầu đăng nhập lại.
- Tránh vòng lặp retry vô hạn khi API trả 401.
- Auth state không phải nguồn phân quyền cuối cùng; Backend vẫn xác thực mọi request.

## 8. Environment and deployment

Phát triển local đã dùng:

```env
COOKIE_SECURE=false
CLIENT_URL=http://localhost:3000
```

Production phải dùng HTTPS và `COOKIE_SECURE=true`. Nếu Client/API cross-site, phải thiết kế lại SameSite, CORS và CSRF một cách đồng bộ; không chỉ đổi cookie flag riêng lẻ.

## 9. Secrets

`ACCESS_TOKEN_SECRET` phải có entropy cao, khác nhau giữa môi trường, không commit vào Git và không ghi vào log. Khi rotate secret, cần có kế hoạch ảnh hưởng đến Access Token đang phát hành.
