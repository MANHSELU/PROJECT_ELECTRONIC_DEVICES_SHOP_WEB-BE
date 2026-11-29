# Báo giá, Lên đơn tại quầy, Đặt hàng NCC, Lắp ráp, Nhập kho và Vai trò nhân viên – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cho shop PC vận hành đúng thực tế: sale báo giá mọi món (kể cả chưa có/ngoài danh mục), lên đơn tại quầy, theo dõi đặt hàng nhà cung cấp tới khi hàng về, thợ lắp ráp theo hàng chờ, nhập kho bằng phiếu và mọi thay đổi kho có thẻ kho; phân quyền ADMIN / SALE / TECHNICIAN / MEMBER.

**Architecture:** Mở rộng bảng `orders`/`order_detail` hiện có cho cả đơn web và đơn tại quầy (cách A trong spec). Bảng mới: Supplier, Quote, QuoteLine, ProcurementItem, StockReceipt, StockReceiptLine, StockMovement. Mọi thay đổi tồn kho đi qua một service duy nhất `StockLedgerService` (ghi thẻ kho trong cùng transaction). Một `SchemaMigrationRunner` chạy khi khởi động trên MySQL để đổi cột enum sang VARCHAR và đổi `CONFIRMED` → `READY`.

**Tech Stack:** Spring Boot 3.5.5, Java 17, Spring Data JPA, Spring Security (`@PreAuthorize`), MySQL (dev) / H2 (test, `application-test.properties`), React 18 + Vite + TS + Tailwind 3.

**Spec:** `docs/superpowers/specs/2026-11-29-quote-order-roles-design.md` (đọc toàn bộ, gồm mục 7 và 8).

## Global Constraints

- Backend trong `backend/`, frontend trong `frontend/`; nhánh `feature/<chức năng>` tách từ `develop`, merge lại `develop` ở local; commit `type(scope): mô tả` tiếng Anh, ≤72 ký tự; **không Co-Authored-By**, không push.
- Code mức fresher/junior: `for`/`if`, không stream/Optional chain dài, không lambda lồng, không ternary lồng, không record/var; **không viết comment trong code** (Java, TS, CSS, properties).
- Layering: Controller → Service (interface trong `Interface/` + impl) → Repository; `@Autowired` field; DTO + Mapper; lỗi nghiệp vụ `AppException(ErrorCode.X)`; mã lỗi mới thêm **cuối** enum, dải **20000+**.
- **Không dùng `Sort`/`Sort.by` với tên thuộc tính có `_`**; sắp xếp bằng JPQL `order by` hoặc Criteria `orderBy`.
- Không thêm thư viện mới (backend lẫn frontend). Giao diện theo `docs/DESIGN-gaming.md`.
- Test: `cd backend && .\mvnw.cmd -q clean test` phải pass toàn bộ (hiện 219 test), H2 tự đủ; frontend `npm run build` pass.
- Không sửa `application.properties` thật; không `ddl-auto=create`.

## Review Focus

1. **Bán vượt kho khi hai đơn cùng lấy món cuối** (web và tại quầy cùng lúc) — phải dùng cập nhật có điều kiện, một bên chuyển phần thiếu sang `TO_ORDER`, không bao giờ tồn âm. Test ở Task 1 (`ledgerDecreaseNeverGoesNegative`) và Task 5 (`counterOrderSplitsShortageIntoToOrderLine`).
2. **Hủy đơn đã có hàng về / đã giữ một phần** — chỉ hoàn kho đúng phần RESERVED/ARRIVED loại STOCK, việc đặt chưa về thành CANCELLED, thẻ kho ghi `ORDER_CANCEL_RETURN`. Test ở Task 5 (`cancelCounterOrderReturnsOnlyReservedStock`).
3. **Phân quyền gọi thẳng API** — TECHNICIAN gọi API báo giá/đơn/kho → 403; SALE gửi giá/isActive khi sửa sản phẩm → 403; SALE gọi dashboard/settings/vouchers ghi → 403. Test ở Task 2 (`roleMatrixIsEnforced`).
4. **Dữ liệu cũ trong MySQL** — đơn có `status = 'CONFIRMED'` phải thành `READY`, cột enum đổi được, runner chạy nhiều lần không lỗi. Test ở Task 1 (`migrationSqlIsIdempotentText`) và kiểm tra tay khi tích hợp.
5. **Link báo giá công khai** — không lộ người lập, giá nhập, email; token sai → 404; báo giá hết hạn vẫn xem được kèm cờ hết hạn. Test ở Task 4 (`publicQuoteHidesInternalFields`).

---

## Đợt 0 — Nền tảng (tuần tự, một worker)

### Task 1: Vai trò, trạng thái đơn mới, migrate MySQL, thẻ kho

**Files:**
- Modify: `backend/src/main/java/Model/Users.java` (Role thêm `SALE`, `TECHNICIAN`), `Model/Order.java`, `Model/OrderDetail.java`, `Util/OrderStatusRules.java`, `Services/order/OrderServiceImpl.java`, `OrderCancelService.java`, `OrderExpirationService.java`, `AdminOrderServiceImpl.java`, mọi chỗ dùng `Order.Status.CONFIRMED` (FE: `frontend/src/utils/orderLabels.ts` và trang có nút trạng thái), test dùng `CONFIRMED`.
- Create: `Config/SchemaMigrationRunner.java`, `Model/StockMovement.java`, `Repository/product/StockMovementRepository.java`, `Interface/StockLedgerService.java`, `Services/product/StockLedgerServiceImpl.java`, `test/java/Api/StockLedgerApiTest.java`.

**Interfaces – Produces:**
- `Order.Status`: `PENDING, WAITING_STOCK, WAITING_ASSEMBLY, ASSEMBLING, READY, SHIPPING, DELIVERED, CANCELLED` (bỏ `CONFIRMED`).
- `Order.PaymentMethod`: thêm `CASH`. `Order.Source`: `WEB, STAFF`.
- `Order` thêm: `source` (mặc định WEB), `createdBy` (Users), `customerName`, `customerPhone`, `needsAssembly` (boolean), `depositAmount` (BigDecimal, mặc định 0), `quote` (Quote, thêm ở Task 4 – Task 1 chưa tạo), `assignedTechnician` (Users), `assemblyNote`, `assemblyStartedAt`, `assemblyFinishedAt`.
- `OrderDetail` thêm: `lineType` (`STOCK`, `CUSTOM`; mặc định STOCK), `name`, `spec`, `fulfillment` (`RESERVED`, `TO_ORDER`, `ARRIVED`; mặc định RESERVED); `product` nullable.
- `OrderStatusRules.isValidTransition(from, to)`: PENDING→{READY, WAITING_STOCK, WAITING_ASSEMBLY, CANCELLED}; WAITING_STOCK→{WAITING_ASSEMBLY, READY, CANCELLED}; WAITING_ASSEMBLY→{ASSEMBLING, CANCELLED}; ASSEMBLING→{READY, WAITING_STOCK, CANCELLED}; READY→{SHIPPING, DELIVERED, CANCELLED}; SHIPPING→{DELIVERED}.
- `StockMovement.Type`: `RECEIPT, SALE, ORDER_CANCEL_RETURN, DEFECT, ADJUSTMENT, RECEIPT_CANCEL`.
- `StockLedgerService`: `boolean decrease(Products product, int quantity, StockMovement.Type type, String refType, Integer refId, String actorEmail, String reason)` (dùng `ProductRepository.decreaseStock`, trả false nếu không đủ), `void increase(Products product, int quantity, StockMovement.Type type, String refType, Integer refId, String actorEmail, String reason)`, `Page<StockMovementDTO>`-style `StockMovementPageDTO listMovements(int productId, int page, int size)`.
- `SchemaMigrationRunner` (ApplicationRunner, chạy mọi profile, chỉ thực thi khi `DatabaseMetaData.getDatabaseProductName()` chứa "MySQL"): `ALTER TABLE orders MODIFY status VARCHAR(30)`, `ALTER TABLE orders MODIFY payment_method VARCHAR(20)`, `UPDATE orders SET status='READY' WHERE status='CONFIRMED'`; bỏ qua lỗi "bảng chưa tồn tại"; idempotent.

- [ ] Step 1: Viết test `StockLedgerApiTest.ledgerDecreaseNeverGoesNegative` (kho 1, decrease 2 → false, kho vẫn 1, không có movement), `ledgerWritesMovementWithQuantityAfter` (increase 5 RECEIPT → movement +5, quantityAfter = 6), `webOrderCreatesSaleMovement`, `cancelWebOrderCreatesReturnMovement`; sửa `OrderStatusRulesTest`/`OrderApiTest` sang `READY`; thêm `OrderStatusRulesTest.newStaffTransitions` theo bảng trên.
- [ ] Step 2: Chạy `.\mvnw.cmd -q clean test` → thấy fail.
- [ ] Step 3: Cài đặt entity/enum/service/runner; thay mọi lời gọi `productRepository.decreaseStock/increaseStock` trong service đơn hàng bằng `StockLedgerService`; `OrderExpirationService` chỉ xử lý `source = WEB`; luồng web dùng `READY` thay `CONFIRMED` (admin xác nhận đơn web: PENDING→READY).
- [ ] Step 4: `.\mvnw.cmd -q clean test` → toàn bộ pass.
- [ ] Step 5: Commit (vài commit nhỏ: roles+status, ledger, migration).

### Task 2: Quyền theo vai trò, quản lý nhân viên, sản phẩm cho SALE, điều chỉnh kho

**Files:**
- Modify: các controller admin hiện có (`@PreAuthorize`), `Services/product/AdminProductServiceImpl.java`, `Controller/admin/AdminUserController.java`, `Services/admin/AdminUserServiceImpl.java`, controller hồ sơ/đổi mật khẩu (thêm SALE, TECHNICIAN), `Config/DevAccountSeeder.java`.
- Create: `Controller/admin/AdminStaffController.java` (hoặc thêm vào AdminUserController), `DTO/CreateStaffDTO.java`, `DTO/ChangeRoleDTO.java`, `DTO/StockAdjustDTO.java`, `test/java/Api/RolePermissionApiTest.java`.

**Interfaces – Consumes:** `StockLedgerService` (Task 1). **Produces:**
- `POST /api/admin/staff` (ADMIN) `{name, email, password, role: SALE|TECHNICIAN}` → 201 AdminUserDTO; email trùng → 409; mật khẩu theo `PasswordRules`.
- `PATCH /api/admin/users/{id}/role` (ADMIN) `{role: MEMBER|SALE|TECHNICIAN}`; không đổi admin, không đổi chính mình, không cấp ADMIN → 400.
- `POST /api/admin/products/{id}/stock-adjust` (ADMIN, SALE) `{quantityChange, reason}`; lý do rỗng → 400; tồn âm → 400; ghi `ADJUSTMENT`.
- `GET /api/admin/products/{id}/stock-movements?page=&size=` (ADMIN, SALE) → `{items:[{id,type,quantityChange,quantityAfter,reason,refType,refId,createdBy,createdAt}],page,size,totalElements,totalPages}`.
- PATCH sản phẩm: trường `quantity` bị bỏ qua (chỉ đổi qua stock-adjust); SALE gửi `price`/`priceTiers`/`isActive`/`categoryId`/`sku` → 403. POST tạo sản phẩm: chỉ ADMIN; tồn ban đầu ghi `ADJUSTMENT` "Tồn đầu kỳ".
- Ma trận quyền mục 3 + mục 8 của spec áp lên các endpoint hiện có: dashboard, settings, voucher ghi, categories ghi, users ban/unban, tạo sản phẩm: ADMIN; orders admin, messages admin, reviews admin, products xem/sửa (giới hạn), voucher list: ADMIN+SALE; TECHNICIAN không vào API admin nào ngoài `/api/tech/**` (Task 7).
- Seed dev: `sale@shop.local / Sale@123` (SALE), `tech@shop.local / Tech@123` (TECHNICIAN).

- [ ] Step 1: Test `RolePermissionApiTest.roleMatrixIsEnforced` (bảng các cặp endpoint × vai trò → mã mong đợi), `adminCreatesStaff`, `cannotGrantAdminOrChangeSelf`, `saleCannotChangePrice`, `stockAdjustRequiresReasonAndNoNegative`, `stockMovementsListed`.
- [ ] Step 2: Chạy test → fail. Step 3: cài đặt. Step 4: toàn bộ test pass. Step 5: commit.

## Đợt 1 — song song sau khi Đợt 0 merge

### Task 3: Nhà cung cấp + Phiếu nhập kho (backend)

**Files:** Create `Model/Supplier.java`, `Model/StockReceipt.java`, `Model/StockReceiptLine.java`, repositories, `Interface/SupplierService.java`, `Interface/StockReceiptService.java`, impl, controllers `/api/admin/suppliers`, `/api/admin/stock-receipts`, DTO/Mapper, `test/java/Api/StockReceiptApiTest.java`.
**Interfaces – Produces (dùng ở Task 5):**
- `StockReceiptService.createCompletedForOrderArrival(Order order, List<ReceiptLineInput> lines, String actorEmail)` → `StockReceipt` (tạo phiếu `COMPLETED` gắn đơn; dòng có product thì `StockLedgerService.increase(..., RECEIPT, "RECEIPT", receiptId, ...)`).
- REST như spec mục 8 (`/complete`, `/cancel`, chỉ sửa khi DRAFT, hủy COMPLETED chỉ ADMIN và đủ tồn); mã phiếu `PN` + yyyyMMdd + `-` + 4 số; dòng sản phẩm mới tạo `Products` `is_active=false`.
- Supplier: `GET/POST/PATCH /api/admin/suppliers` `{id,name,phone,zalo,note,isActive}`.
- [ ] Tests: `completeReceiptIncreasesStockAndWritesMovements`, `newProductLineCreatesHiddenProduct`, `cannotEditCompletedReceipt`, `saleCannotCancelCompletedReceipt`, `cancelCompletedFailsWhenStockInsufficient`, `supplierCrud`. Chạy → fail → cài → pass → commit.

### Task 4: Báo giá (backend)

**Files:** Create `Model/Quote.java`, `Model/QuoteLine.java`, repositories, `Interface/QuoteService.java`, impl, `Controller/admin/AdminQuoteController.java`, `Controller/user/PublicQuoteController.java`, DTO/Mapper, `test/java/Api/QuoteApiTest.java`. Modify `Model/Order.java` (thêm `quote` ManyToOne), `Constants/PublicEndPoints.java` (`/api/quotes/view/**`).
**Interfaces – Produces (dùng ở Task 5, Task 9):**
- `QuoteService.markOrdered(int quoteId, Order order)`; `Quote` status `DRAFT, SENT, ORDERED, EXPIRED, CANCELLED`.
- REST: `GET /api/admin/quotes?status=&keyword=&page=&size=` (items: id, quoteCode, customerName, customerPhone, status, subtotal, validUntil, createdBy, createdAt), `GET/POST/PATCH /api/admin/quotes/{id}` (body: `{customerId?, customerName, customerPhone, customerNote, validUntil?, note, lines:[{lineType, productId?, name, spec, quantity, unitPrice, warrantyMonths?, note}]}`; response kèm từng dòng `stockQuantity` và `availability: IN_STOCK|NEED_ORDER|CUSTOM`), `POST .../{id}/send`, `POST .../{id}/cancel`, `GET /api/quotes/view/{token}` (không có createdBy, email, purchasePrice; có `expired: boolean`).
- Quy tắc trạng thái theo spec mục 7.8; mã `BG` + yyyyMMdd + `-` + 4 số; `validUntil` mặc định +3 ngày; `shareToken` UUID.
- [ ] Tests: `createQuoteWithStockAndCustomLines`, `quoteDoesNotTouchStock`, `editSentQuoteKeepsToken`, `expiredQuoteCanBeExtended`, `publicQuoteHidesInternalFields`, `unknownTokenIs404`, `technicianCannotAccessQuotes`. Chạy → fail → cài → pass → commit.

### Task 8: Khung khu quản trị theo vai trò + Nhân viên + Kho (frontend)

**Files:** Modify `frontend/src/components/admin/RequireAdmin.tsx` (cho ADMIN/SALE/TECHNICIAN), `AdminLayout.tsx` (menu theo vai trò, trang mặc định theo vai trò), `pages/admin/AdminUsersPage.tsx` (tạo nhân viên, đổi vai trò), `pages/admin/AdminProductFormPage.tsx` (SALE: khóa giá/giá bậc/ẩn hiện/danh mục/SKU; ô tồn kho chỉ hiển thị; nút "Điều chỉnh kho", tab "Lịch sử kho"); Create `src/api/staff.ts`, `src/api/stock.ts`, `src/types/staff.ts`, `components/admin/StockAdjustDialog.tsx`, `components/admin/StockMovementTable.tsx`, `config/adminMenu.ts` (danh sách mục + vai trò được thấy).
**Interfaces – Consumes:** API Task 2. **Produces:** `adminMenu` để các task FE sau thêm mục (Báo giá, Lên đơn, Đặt hàng NCC, Nhà cung cấp, Phiếu nhập, Hàng chờ lắp ráp, Việc cần làm).
- [ ] `npm run build` pass; commit theo từng phần.

## Đợt 2 — sau khi Task 3 và Task 4 merge

### Task 5: Lên đơn tại quầy + Đặt hàng NCC (backend)

**Files:** Create `Model/ProcurementItem.java`, repository, `Interface/CounterOrderService.java`, impl, `Interface/ProcurementService.java`, impl, `Controller/admin/AdminCounterOrderController.java` (hoặc mở rộng AdminOrderController), `Controller/admin/AdminProcurementController.java`, DTO, `test/java/Api/CounterOrderApiTest.java`. Modify `OrderCancelService` (hoàn kho đúng phần, hủy việc đặt), `OrderMapper/OrderDTO` (thêm source, customerName/Phone, depositAmount, needsAssembly, lines lineType/fulfillment/name/spec, assignedTechnician name, assemblyNote), `OrderServiceImpl.cancelMyOrder` (chặn source STAFF), dashboard (doanh thu tính CASH đã giao).
**Interfaces – Consumes:** `StockLedgerService`, `StockReceiptService.createCompletedForOrderArrival`, `QuoteService.markOrdered`. **Produces:**
- `POST /api/admin/orders` (ADMIN, SALE) `{quoteId?, customerId?, customerName, customerPhone, lines:[{lineType, productId?, name, spec, quantity, unitPrice}], shippingFee, depositAmount, needsAssembly, paymentMethod: CASH|COD|BANK_TRANSFER, pickupAtStore: boolean, shippingAddress?, note}` → 201 OrderDTO; trạng thái ban đầu theo spec 7.1; tách dòng thiếu thành TO_ORDER (spec 5.4).
- `PATCH /api/admin/orders/{id}` (đơn STAFF) chỉ `depositAmount, needsAssembly, note, shippingAddress, paymentMethod, pickupAtStore`.
- `GET /api/admin/procurements?status=&supplierId=&page=&size=`, `PATCH /api/admin/procurements/{id}` `{supplierId?, purchasePrice?, status?: NEED_ORDER|ASKED|ORDERED, expectedDate?, note?}`, `POST /api/admin/procurements/{id}/arrive` → tạo phiếu nhập qua Task 3, dòng → ARRIVED, tự chuyển trạng thái đơn khi đủ.
- `GET /api/admin/todo` (ADMIN, SALE) → `{webOrdersPending, ordersWaitingStock, procurementsOpen, ordersReady, assemblyQueue}`.
- [ ] Tests: `counterOrderWithEnoughStockStartsReady`, `counterOrderNeedingAssemblyStartsWaitingAssembly`, `counterOrderSplitsShortageIntoToOrderLine`, `customLineAlwaysToOrder`, `arriveMovesOrderForwardWhenComplete`, `arriveCreatesCompletedReceipt`, `cancelCounterOrderReturnsOnlyReservedStock`, `memberCannotCancelStaffOrder`, `expirationJobIgnoresStaffOrders`, `orderFromQuoteMarksQuoteOrdered`, `cannotOrderExpiredOrOrderedQuote`, `patchStaffOrderAllowedFieldsOnly`. Chạy → fail → cài → pass → commit.

### Task 9: Nhà cung cấp, Phiếu nhập, Báo giá (frontend)

**Files:** Create `pages/admin/AdminSuppliersPage.tsx`, `AdminStockReceiptsPage.tsx`, `AdminStockReceiptFormPage.tsx`, `AdminQuotesPage.tsx`, `AdminQuoteFormPage.tsx`, `pages/QuotePrintPage.tsx` (bản in cho cả admin và link công khai), `pages/PublicQuotePage.tsx` (`/bao-gia/:token`), `components/admin/ProductPicker.tsx` (tìm theo tên/mã, trả về sản phẩm + giá áp dụng + tồn kho), `src/api/suppliers.ts`, `receipts.ts`, `quotes.ts`, types tương ứng; Modify `App.tsx`, `config/adminMenu.ts`.
**Interfaces – Consumes:** API Task 3, Task 4. **Produces:** `ProductPicker` (props `onPick(product)`) dùng lại ở Task 10; nút "Lên đơn" trên báo giá điều hướng `/admin/orders/new?quoteId=<id>`.
- [ ] `npm run build` pass; commit theo từng trang.

## Đợt 3 — sau khi Task 5 merge

### Task 6: (đã gộp vào Task 5)

### Task 7: Lắp ráp (backend)

**Files:** Create `Interface/AssemblyService.java`, impl, `Controller/tech/AssemblyController.java`, DTO (`AssemblyJobDTO` không có giá), `test/java/Api/AssemblyApiTest.java`. Modify `Constants`/Security nếu cần cho `/api/tech/**`.
**Interfaces – Consumes:** Order fields (Task 1), ProcurementItem (Task 5). **Produces:** `GET /api/tech/jobs`, `POST /api/tech/jobs/{orderId}/claim|start|finish|report-issue` theo spec 5.7 + 7.3 (`report-issue` body `{orderDetailId, quantity, note}`).
- [ ] Tests: `technicianSeesOnlyAssemblyJobsWithoutPrices`, `claimOnlyOnce`, `startThenFinishMovesToReady`, `finishRequiresNote`, `reportIssueCreatesReplacementLineAndDefectMovement`, `replacementArrivalReturnsToWaitingAssemblyWithSameTechnician`, `saleCanViewButNotClaim`. Chạy → fail → cài → pass → commit.

### Task 10: Lên đơn tại quầy, Đặt hàng NCC, Hàng chờ lắp ráp, Việc cần làm, chi tiết đơn (frontend)

**Files:** Create `pages/admin/AdminCounterOrderFormPage.tsx` (`/admin/orders/new`, điền sẵn khi có `?quoteId`), `AdminProcurementsPage.tsx`, `AdminAssemblyBoardPage.tsx` (cột Chờ lắp / Đang lắp / Của tôi), `AdminTodoPage.tsx`, `src/api/counterOrders.ts`, `procurements.ts`, `assembly.ts`, types; Modify `AdminOrderDetailPage.tsx` (nguồn đơn, cọc/còn lại, tình trạng từng dòng, thợ, ghi chú lắp, sửa các trường cho phép), `pages/OrderDetailPage.tsx` (khách thấy bước mới, ẩn nút hủy với đơn STAFF), `utils/orderLabels.ts` (nhãn trạng thái mới), `App.tsx`, `config/adminMenu.ts`.
- [ ] `npm run build` pass; commit theo từng trang.

## Đợt 4 — Tích hợp

### Task 11: Kiểm tra tích hợp
- [ ] `cd backend && .\mvnw.cmd -q clean test` toàn bộ pass; `cd frontend && npm run build` pass.
- [ ] Chạy app thật (profile dev) với MySQL: xác nhận migrate (đơn `CONFIRMED` cũ thành `READY`), đăng nhập 4 vai trò, đi trọn luồng: báo giá (dòng có sẵn + hết hàng + gõ tay) → lên đơn → đặt NCC → hàng về (phiếu nhập tự tạo, thẻ kho) → thợ nhận, lắp, xong → sẵn sàng → giao; kiểm tra 403 theo vai trò.
