# Database Schema

> Phân biệt schema đã triển khai và schema nghiệp vụ dự kiến. Đây không phải bản dump đầy đủ của MongoDB.

## 1. Database

- Database: `marketplace_db`
- Engine: MongoDB
- ODM: Mongoose
- Local replica set: `rs0`

## 2. Collections đã triển khai và đã xem code

### 2.1. `users` — `server/src/models/User.js`

| Field | Type | Rules |
|---|---|---|
| `fullName` | String | required, trim, maxlength 100 |
| `email` | String | required, lowercase, trim, unique |
| `password` | String | required, `select: false`; lưu bcrypt hash |
| `phone` | String | default `""` |
| `role` | String | enum `customer`, `seller`, `admin`; default `customer` |
| `status` | String | enum `active`, `blocked`; default `active` |
| timestamps | Date | Mongoose timestamps (`createdAt`, `updatedAt`) |

Không trả password hoặc password hash trong API response.

### 2.2. `refreshsessions` — `server/src/models/RefreshSession.js`

| Field | Type | Rules |
|---|---|---|
| `userId` | ObjectId | ref `User`, required, indexed |
| `tokenHash` | String | required, unique; SHA-256 hash, không lưu raw token |
| `expiresAt` | Date | required, TTL index |
| `revokedAt` | Date | default `null` |
| timestamps | Date | Mongoose timestamps |

TTL index được cấu hình trên `expiresAt` với `expireAfterSeconds: 0`. MongoDB TTL cleanup không tức thời; Service vẫn phải tự kiểm tra `expiresAt`.

## 3. Collections nghiệp vụ đã thống nhất ở mức thiết kế

Các collection sau là kế hoạch nghiệp vụ, không được hiểu là Model đã tồn tại:

| Collection đề xuất | Vai trò / dữ liệu chính cần thiết |
|---|---|
| `sellerapplications` | Người nộp, thông tin hồ sơ, trạng thái, reviewer, lý do và thời điểm xét duyệt |
| `stores` | Chủ sở hữu, tên, slug, mô tả, trạng thái và thông tin cửa hàng |
| `categories` | Tên, slug, quan hệ danh mục cha/con, trạng thái |
| `products` | Store, Category, tên, mô tả, giá, tồn kho, ảnh, trạng thái |
| `carts` | Customer và các cart items |
| `orders` | Customer, địa chỉ snapshot, tổng tiền do Server tính, trạng thái tổng |
| `sellerorders` | Order cha, Store/Seller, các item snapshot và trạng thái fulfillment |
| `payments` | Order, provider, amount, trạng thái, mã giao dịch và idempotency/webhook metadata |
| `reviews` | Customer, Product, OrderItem, rating, nội dung và trạng thái |
| `notifications` | Người nhận, loại, nội dung, trạng thái đọc và tham chiếu |

`Addresses` hiện được định hướng là dữ liệu nhúng trong User; cấu trúc field chi tiết chưa được xác nhận.

### 3.1. SellerApplication và Store — thiết kế đề xuất, chưa tạo Model

| SellerApplication field | Kiểu / quy tắc dự kiến |
|---|---|
| userId | ObjectId ref User, lấy từ auth |
| storeName | String, trim, required |
| storeDescription | String, trim, required |
| contactPhone | String, required |
| status | pending / approved / rejected, default pending |
| reviewedBy | ObjectId ref User (Admin), null khi pending |
| reviewedAt | Date, null khi pending |
| rejectionReason | String, chỉ có khi rejected |
| approvedStoreId | ObjectId ref Store, chỉ có khi approved |
| timestamps | createdAt, updatedAt |

- Đề xuất unique index có điều kiện theo userId cho trạng thái pending/approved để chống hồ sơ đồng thời; rejected được lưu lịch sử. Chọn cú pháp index phù hợp phiên bản MongoDB khi triển khai.
- Store dự kiến ownerId (unique nếu policy một Store/Seller được duyệt), name, slug unique do server sinh, description, contactPhone, status và timestamps.
- Approval transaction: điều kiện application pending, User active/customer; tạo Store và cập nhật User + SellerApplication cùng transaction. Unique indexes chống tạo trùng Store và hồ sơ. Không tạo Model trước khi policy được xác nhận.

## 4. Quan hệ nghiệp vụ dự kiến

```text
User (customer) 1 --- n SellerApplications
User (seller)   1 --- 1..n Stores        [cần chốt cardinality]
Store           1 --- n Products
Category        1 --- n Products
User (customer) 1 --- n Carts/Orders
Order           1 --- n SellerOrders
Store           1 --- n SellerOrders
SellerOrder     1 --- n order items (snapshot)
OrderItem       0..1 --- 1 Review       [quy tắc duy nhất cần enforce]
Order           1 --- n Payment attempts (nếu hỗ trợ thử lại)
User            1 --- n Notifications
User            1 --- n RefreshSessions
```

Cardinality của User–Store, Cart, Payment và các quan hệ phụ thuộc cần được chốt trong thiết kế chi tiết trước khi tạo Model.

## 5. Snapshot và tính toàn vẹn

- Order item cần giữ snapshot thông tin sản phẩm và giá tại thời điểm mua.
- Địa chỉ giao hàng nên được snapshot vào Order để thay đổi Address trong User không làm thay đổi đơn cũ.
- Tồn kho phải được cập nhật có điều kiện/atomic để ngăn overselling.
- Dùng transaction cho các thao tác nhiều document cần commit/rollback cùng nhau.
- Tạo unique index phù hợp cho các quy tắc duy nhất (email, tokenHash, review theo order item, v.v.).

## 6. Những quyết định còn mở

Trước khi triển khai các Model nghiệp vụ, cần xác nhận:

- Seller có thể sở hữu nhiều Store hay chỉ một Store.
- Một Customer có một hay nhiều Cart; có hỗ trợ guest cart không.
- Cấu trúc Product variants/SKU.
- Cách lưu ảnh và nhà cung cấp lưu trữ.
- Order status và SellerOrder status transitions.
- Một Order có thể có nhiều Payment attempts không.
- Chính sách refund/cancel/stock restoration.
- Quy tắc review duy nhất và quyền chỉnh sửa review.
