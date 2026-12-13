# Changelog

Các thay đổi đáng kể về kiến trúc, nghiệp vụ, schema, API và bảo mật được ghi tại đây. Không dùng file này thay cho Git history.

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
