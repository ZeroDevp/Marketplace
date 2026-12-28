# Changelog

Các thay đổi đáng kể về kiến trúc, nghiệp vụ, schema, API và bảo mật được ghi tại đây. Không dùng file này thay cho Git history.

# 2026-12-28 — Authentication Frontend, Protected Routes & RBAC

## Thay đổi đã triển khai theo quá trình làm việc

- Login UI: màu chữ rõ trong Dark Mode, tích hợp Auth Context.
- `server/src/middlewares/auth.middleware.js`: req.user bổ sung fullName; `GET /api/users/me` thống nhất AuthUser.
- `client/src/services/{api,auth.service,token.service}.ts`: protected request opt-in, ApiError, token/session version, single-flight, GET retry tối đa một lần; không refresh khi 403 hoặc public/auth API.
- `client/src/features/auth/auth.context.tsx`: AuthProvider/useAuth, restore session, logout và listener khi phiên bị xóa.
- Logout chặn refresh mới và chờ request login/refresh đang chạy trước khi logout; xử lý kết quả đến muộn trong cùng tab.
- `client/src/features/auth/require-auth.tsx`, route group `(protected)`: account, customer, seller, admin; trang Account tách Client component/Server wrapper để xử lý Instant Navigation validation của Next.js.
- `server/src/modules/users/user.route.js`: bổ sung customer test API; giữ admin/seller API kiểm thử.
- Không thay đổi stack Next.js/Express/MongoDB hoặc mô hình token. Không migration database ở bước Authentication này.

## Kiểm thử được người phát triển xác nhận (local)

- Login và getMe: 200, đầy đủ id/fullName/email/role.
- Reload: refresh 200 + me 200.
- Logout thường/race condition với refresh: PASS, đăng nhập lại thành công.
- 5 request protected 401, một refresh, 5 fulfilled; refresh thất bại cho 5 rejected và đăng nhập lại được.
- Backend RBAC Admin/Customer; lỗi route Customer đã được khắc phục sau khi khởi động lại Backend.
- Frontend RBAC: PASS theo xác nhận người phát triển.
- Các test mô phỏng trong phiên hỗ trợ: 6/6 Logout, 8/8 Auto Refresh/Retry, 12/12 tổ hợp role middleware. Không đồng nhất với kiểm thử tích hợp trên máy local.

## Chốt phiên làm việc — 28/12/2026

- **Điểm dừng:** Phase 2 — Auth Context, Protected Routes & RBAC.
- **Kết quả đã xác nhận:** Login, Current User API, Session Restoration, Logout và race condition cùng tab, Automatic Refresh & Limited Retry (5 fulfilled khi refresh thành công; 5 rejected khi refresh thất bại và đăng nhập lại được), Frontend RBAC và Backend RBAC Admin/Customer.
- **Phạm vi chưa xác nhận:** Register UI, positive case Seller, kiểm tra guest API 401 nếu chưa thực hiện, authentication liên tab, dọn các nút/route kiểm thử và log debug. Không đánh dấu toàn bộ các hạng mục còn lại là Completed.
- **Quyết định:** dừng phát triển tại Phase 2 hôm nay; Phase 3 chỉ ở trạng thái chuẩn bị thiết kế. Chưa tạo SellerApplication/Store Model, chưa triển khai API nghiệp vụ, chưa migration Database.
- **Phiên tiếp theo (dự kiến 29/12/2026):** bắt đầu Phase 3 — Seller Registration & Approval; xác nhận các policy MVP ở BUSINESS_RULES.md mục 2.1 (cardinality User–Store, hồ sơ pending/rejected, thông tin hồ sơ và quy tắc phê duyệt) trước khi triển khai SellerApplication Model và indexes. Nếu dọn mã kiểm thử chưa xong, hoàn tất và kiểm tra hồi quy trước.
- **Nguyên tắc tiếp tục:** giữ Modular Monolith, MongoDB/Mongoose, access token in memory, refresh cookie HttpOnly, Backend là nguồn phân quyền cuối cùng; triển khai theo từng file hoặc nhóm liên quan, kiểm thử rồi mới chuyển bước.

## Pending / bước tiếp theo

- Dọn nút test getMe/refresh/logout/RBAC, route test-refresh và console.log debug; chưa xác nhận đã dọn.
- Register UI, positive case Seller, kiểm thử guest API 401 nếu chưa thực hiện, multi-tab authentication, production hardening.
- Rà soát route POST /api/products prototype công khai trong mã nguồn ban đầu.
- Phase 3 — Seller Registration & Approval: policy MVP trong BUSINESS_RULES.md mục 2.1 và contract/schema đề xuất đang chờ duyệt. Chưa tạo SellerApplication/Store Model hoặc thay đổi dữ liệu.

> Bản ghi dựa trên các kết quả đã được người phát triển báo cáo trong cuộc trao đổi. RAR ban đầu không chứa những thay đổi local sau đó; cần đối chiếu trước khi ghi đè tài liệu local.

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
