# Development Roadmap

> Lộ trình chuẩn đề xuất. Các giai đoạn chỉ chuyển sang Completed sau khi code, kiểm thử và được xác nhận.

## Nguyên tắc

- Làm theo dependency; không xây nghiệp vụ phụ thuộc trước nền tảng cần thiết.
- Một bước nhỏ/một file hoặc nhóm file liên quan tại một thời điểm.
- Kiểm tra code hiện tại trước khi đề xuất thay đổi.
- Phân biệt Planned, In Progress, Implemented, Testing, Passed và Completed.

## Giai đoạn 0 — Nền tảng Backend và Authentication

**Trạng thái:** Backend Authentication đã triển khai; người phát triển xác nhận các phần rà soát liên quan đã kiểm tra.

- [x] MongoDB/Mongoose connection.
- [x] User Model.
- [x] RefreshSession Model.
- [x] Register/Login/Refresh/Logout backend.
- [x] JWT Access Token và opaque Refresh Token.
- [x] Rotation, reuse detection, session revocation.
- [x] Các kiểm thử bảo mật Authentication đã báo cáo 6/6 PASS.

## Giai đoạn 1 — Authentication Frontend

**Trạng thái:** Planned / bước tiếp theo.

1. Xác nhận cấu trúc và biến môi trường Client.
2. Xây API client (`client/src/services/api.ts`).
3. Xây Auth service (`auth.service.ts`).
4. Quản lý Access Token trong memory.
5. Tự refresh khi Access Token hết hạn; single-flight và retry giới hạn.
6. Register/Login UI.
7. Logout và lấy current user.
8. Kiểm thử cookie credentials, refresh, reload và session expiry.

## Giai đoạn 2 — Auth Context and RBAC

- Auth state/current user.
- Route protection và loading state.
- Customer/Seller/Admin presentation guards.
- Backend role middleware.
- Kiểm thử trực tiếp API để bảo đảm Frontend bypass không vượt quyền.

## Giai đoạn 3 — Seller Registration & Approval

- Chốt policy hồ sơ: fields, sửa hồ sơ, gửi lại, duplicate application.
- SellerApplication Model và indexes.
- Customer submit/status APIs.
- Admin list/detail/approve/reject APIs.
- Approval transaction: cập nhật application, cấp role và tạo/liên kết Store theo policy.
- Ghi nhận reviewer, thời gian và lý do từ chối.
- Frontend Seller application và Admin review dashboard.
- Kiểm thử quyền, race condition và double approval.

## Giai đoạn 4 — Store Management

- Store Model/API.
- Store profile và status.
- Ownership checks.
- Seller dashboard cơ bản.

## Giai đoạn 5 — Category and Product Management

- Category Model/API.
- Product Model/API.
- Product images, SKU/variants nếu có.
- Price/inventory validation.
- Seller ownership và Admin moderation nếu cần.

## Giai đoạn 6 — Cart and Checkout

- Cart Model/API.
- Server-side pricing.
- Address snapshot.
- Stock reservation/decrement strategy.
- Checkout validation.

## Giai đoạn 7 — Order and SellerOrder

- Customer Order và SellerOrder.
- Split theo Store.
- Item snapshots.
- Status transition rules.
- Seller fulfillment APIs và Customer tracking.
- Cancel/refund/restock policy.

## Giai đoạn 8 — Payment

- Payment Model/attempts.
- Payment provider integration.
- Webhook signature verification.
- Idempotent processing.
- Reconciliation và failure handling.

## Giai đoạn 9 — Reviews and Ratings

- Verified-purchase eligibility.
- Review uniqueness.
- Rating aggregation.
- Moderation/edit/delete policy.

## Giai đoạn 10 — Notifications and Admin

- Notifications.
- Admin dashboard.
- User/store/product/order management.
- Reporting and audit trail.

## Giai đoạn 11 — Hardening and Production

- Integration/E2E tests.
- Security review and dependency audit.
- Logging/monitoring.
- Database backup/restore.
- HTTPS, production CORS/cookies/secrets.
- Performance and accessibility.
- Deployment and rollback plan.

## Definition of Done

Một hạng mục chỉ được đánh dấu Completed khi:

1. Business rules được ghi rõ.
2. Code phù hợp kiến trúc và đã review.
3. Validation, authentication, authorization và ownership được kiểm tra.
4. Có test thành công cho happy path và các trường hợp lỗi quan trọng.
5. API/UI được tích hợp và không làm hỏng luồng cũ.
6. Tài liệu liên quan và `CHANGELOG.md` được cập nhật.
7. Chủ dự án xác nhận hoàn tất.
