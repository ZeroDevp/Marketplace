# Security Checklist

> Trạng thái phản ánh những gì đã được cung cấp/xác nhận đến 2026-12-28. Chưa đánh dấu PASS nếu chưa có bằng chứng kiểm thử cụ thể.

## 1. Authentication

- [x] Password hash bằng bcryptjs (cost 12 trong service hiện tại).
- [x] Password field `select: false` trong User Model.
- [x] Access Token JWT HS256, issuer/audience, expiry 15 phút.
- [x] Refresh Token ngẫu nhiên 48 bytes.
- [x] Chỉ lưu SHA-256 hash của Refresh Token trong Database.
- [x] Refresh Token gửi qua HttpOnly Cookie.
- [x] Refresh Token Rotation.
- [x] Refresh Token Reuse Detection.
- [x] Thu hồi các session đang hoạt động khi reuse detection kích hoạt.
- [x] Logout thu hồi session hiện tại.
- [x] Refresh Token hết hạn bị từ chối.
- [x] Tài khoản blocked không refresh được.
- [x] Frontend single-flight refresh đã triển khai và kiểm thử trong cùng một tab.
- [x] Kiểm thử nhiều request đồng thời cùng refresh (5 request, một refresh, 5 fulfilled).
- [x] Automatic refresh protected GET và retry giới hạn; refresh thất bại, 5 rejected và đăng nhập lại được.
- [x] Logout thường và race condition refresh/logout trong cùng tab (người phát triển xác nhận).
- [ ] Kiểm thử liên tab và chính sách session khi mất mạng; chưa hoàn thành.

## 2. Authorization and ownership

- [x] Authentication middleware đọc Bearer token.
- [x] Protected request kiểm tra User tồn tại và active theo code đã cung cấp.
- [x] Role mới nhất lấy từ Database, không dựa vào Role trong token.
- [x] Role middleware đã triển khai; Admin/Customer được người phát triển xác nhận kiểm thử API và Frontend RBAC.
- [ ] Kiểm thử end-to-end Seller với tài khoản được phê duyệt hợp lệ; guest API 401 nếu chưa kiểm thử.
- [ ] Dọn route/UI kiểm thử tạm thời và log debug.
- [ ] Rà soát/vô hiệu hóa POST /api/products prototype nếu còn công khai; chỉ bật lại sau Store ownership.
- [ ] Store ownership checks được triển khai và kiểm thử.
- [ ] Order/SellerOrder ownership checks được triển khai và kiểm thử.
- [ ] Seller chỉ được thao tác dữ liệu Store của mình.
- [ ] Seller role chỉ được cấp sau Admin Approval.

## 3. HTTP and application security

- [x] Helmet được bật trong app.
- [x] CORS cấu hình origin cụ thể và credentials.
- [x] Express JSON body limit 20kb.
- [x] Rate limit được gắn cho login/register trong app code đã cung cấp.
- [x] `x-powered-by` bị disable.
- [x] Error middleware xử lý lỗi tập trung.
- [ ] Xác nhận status code health endpoint và 404 bằng assertion tự động.
- [ ] Health endpoint kiểm tra trạng thái DB thực tế (không dùng giá trị hardcode).
- [ ] Kiểm tra CSRF strategy phù hợp với cách triển khai cookie.
- [ ] Xác nhận production HTTPS, secure cookie và CORS origins.

## 4. Data validation and exposure

- [x] Zod validation được dùng trong Auth controller.
- [x] Register response không trả password.
- [x] Login response chỉ trả các trường User an toàn và Access Token.
- [x] Refresh response không trả raw Refresh Token trong JSON.
- [ ] Rà soát mọi API để whitelist response fields.
- [ ] Rà soát log để bảo đảm không ghi token, password, secret hoặc dữ liệu nhạy cảm.
- [ ] Xác thực tất cả ObjectId/params/query/body theo từng module.
- [ ] Kiểm thử mass assignment và client-supplied role/price/status.

## 5. Database and transaction safety

- [x] MongoDB replica set `rs0` đã được cấu hình local.
- [x] Refresh rotation/reuse xử lý trong transaction.
- [x] RefreshSession có TTL index và Service tự kiểm tra expiry.
- [ ] Atomic inventory decrement và chống tồn kho âm.
- [ ] Idempotency cho checkout/payment/webhook.
- [ ] Transaction strategy cho Order, SellerOrder và inventory.
- [ ] Backup/restore và quyền truy cập Database cho production.

## 6. Release gate

Không phát hành Production cho đến khi các mục phù hợp với phạm vi release được kiểm tra. Mọi mục chưa triển khai phải được ghi là pending; không đánh dấu hoàn thành chỉ vì đã có kế hoạch.
