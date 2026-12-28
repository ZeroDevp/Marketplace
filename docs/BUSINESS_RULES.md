# Business Rules

> Quy tắc nghiệp vụ chuẩn của Marketplace. Quy tắc chưa triển khai được ghi rõ là quy tắc mục tiêu.

## 1. Vai trò và quyền

Các Role hợp lệ:

```js
["customer", "seller", "admin"]
```

- Tài khoản đăng ký mới mặc định là `customer`.
- Client không được tự chọn hoặc tự nâng Role.
- Backend là nơi thực thi quyền; ẩn/hiện giao diện ở Frontend không thay thế authorization.
- Admin có quyền xét duyệt Seller Application.

## 2. Seller Registration & Approval

**Trạng thái mục tiêu:** `pending`, `approved`, `rejected`.

1. Customer gửi hồ sơ đăng ký Seller.
2. Backend tạo Seller Application ở trạng thái `pending`.
3. Admin xem xét hồ sơ.
4. Khi được duyệt, Backend mới cấp Role `seller` và tạo/liên kết Store theo quy trình nhất quán.
5. Khi bị từ chối, tài khoản vẫn là `customer`; lưu lý do từ chối.
6. Chỉ Seller đã được duyệt mới được sử dụng chức năng dành cho người bán.
7. Không cho phép người dùng gửi trực tiếp `role: "seller"` trong request đăng ký hoặc cập nhật hồ sơ.

Chi tiết về gửi lại hồ sơ, sửa hồ sơ pending/rejected và điều kiện tái đăng ký cần được chốt trước khi triển khai.

### 2.1. Đề xuất policy MVP — chờ chủ dự án xác nhận (chưa phải quyết định cuối cùng)

- Customer active được nộp hồ sơ của chính mình; không nhận userId, role, status hoặc reviewer từ Client.
- Một hồ sơ pending hoặc approved tối đa trên mỗi User; không sửa/hủy hồ sơ pending trong MVP.
- Rejected giữ lịch sử, lý do và reviewer; Customer được gửi hồ sơ mới, không ghi đè hồ sơ cũ.
- Hồ sơ dự kiến: storeName (2–100 ký tự), storeDescription (10–500 ký tự), contactPhone (bắt buộc; chuẩn hóa/validation cụ thể khi đặc tả). Không yêu cầu upload giấy tờ trong MVP.
- Mỗi Seller sở hữu một Store trong MVP; slug do Backend sinh và bảo đảm unique.
- Approve chỉ khi hồ sơ pending và User còn active/customer; một transaction tạo Store, cấp role seller và cập nhật hồ sơ approved, reviewedBy, reviewedAt, tham chiếu Store. Store có trạng thái active khi approve thành công.
- Reject chỉ khi pending; lý do bắt buộc, User vẫn customer, không tạo Store. Cả approve/reject lặp lại trả conflict.
- Customer xem hồ sơ chính mình; Seller được xem lại hồ sơ của mình sau phê duyệt; Admin xem/xét duyệt. Role mới chỉ lấy từ Backend; Client cần gọi getMe để cập nhật AuthContext.

Chủ dự án cần duyệt các lựa chọn trên trước khi code. Chính sách Seller/Admin có được mua hàng như Customer hay không vẫn chưa chốt.

## 3. Store ownership

- Seller sở hữu hoặc được gán quyền quản lý Store theo quan hệ được Backend xác thực.
- Seller chỉ được đọc/sửa dữ liệu Store của mình.
- Không dùng `storeId` do Client gửi làm bằng chứng quyền sở hữu; phải xác minh quan hệ trong Database.
- Các thao tác quản trị của Admin phải được bảo vệ bằng Role và ghi nhận phù hợp.

## 4. Product rules

- Product phải thuộc một Store hợp lệ.
- Seller chỉ được tạo/sửa/xóa sản phẩm thuộc Store của mình.
- Giá, trạng thái, tồn kho và dữ liệu quan trọng phải được xác thực ở Backend.
- Quy tắc kiểm duyệt, ẩn sản phẩm, biến thể, SKU và ảnh cần được đặc tả trước khi triển khai Product module.

## 5. Cart and checkout

- Cart thuộc về Customer đã xác thực (nếu có hỗ trợ guest cart thì phải đặc tả riêng).
- Backend tải giá và trạng thái sản phẩm hiện hành để tính tổng; không tin giá/tổng tiền do Client gửi.
- Checkout phải kiểm tra sản phẩm còn bán, Store hợp lệ và tồn kho.
- Cần xác định chính sách phí vận chuyển, giảm giá, thuế và làm tròn trước khi triển khai.

## 6. Multi-vendor order

Một lần checkout có thể chứa sản phẩm từ nhiều Store:

- Tạo một **Customer Order** tổng.
- Tách thành các **SellerOrder** theo từng Store.
- Mỗi Seller chỉ quản lý SellerOrder thuộc Store của mình.
- Trạng thái xử lý/giao hàng của SellerOrder có thể độc lập; quy tắc tổng hợp trạng thái Customer Order phải được định nghĩa rõ.
- Lưu snapshot tên sản phẩm, SKU/variant (nếu có), giá, số lượng và thông tin cần thiết tại thời điểm mua để lịch sử không bị thay đổi khi Product được sửa.

## 7. Inventory and transaction consistency

- Trừ tồn kho phải thực hiện nguyên tử và không cho tồn kho âm.
- Tạo Order, SellerOrder và cập nhật tồn kho cần có chiến lược nhất quán; dùng MongoDB transaction khi phù hợp.
- Xử lý retry/idempotency để tránh tạo đơn hoặc trừ kho nhiều lần.
- Quy tắc hoàn kho khi thanh toán thất bại/hủy đơn cần được đặc tả.

## 8. Payment

- Backend xác minh kết quả thanh toán từ cổng thanh toán hoặc webhook đáng tin cậy.
- Không tin `paymentStatus` do Client gửi.
- Webhook phải được xác thực và xử lý idempotent.
- Phải phân biệt trạng thái Order, SellerOrder và Payment; không dùng một trường trạng thái thay cho tất cả.

## 9. Reviews

- Chỉ Customer có giao dịch mua hợp lệ và sản phẩm đã được giao thành công mới được review.
- Review phải liên kết đến dữ liệu mua hàng cụ thể (ví dụ `orderItemId`) để xác minh.
- Chống review trùng theo quy tắc đã chọn.
- Cần chốt việc cho phép sửa/xóa review và cách tính rating trước khi triển khai.

## 10. User status

- User hiện có trạng thái `active` và `blocked`.
- User không active không được refresh session; các API cần xác thực cũng phải kiểm tra trạng thái User.
- Quy tắc khóa tài khoản, mở khóa và thu hồi toàn bộ session cần được duy trì nhất quán.

## 11. Quy tắc thay đổi

Nếu nghiệp vụ mới mâu thuẫn với tài liệu này, không tự chọn một cách hiểu. Ghi nhận mâu thuẫn, xác nhận quyết định với chủ dự án, sau đó cập nhật tài liệu và code.
