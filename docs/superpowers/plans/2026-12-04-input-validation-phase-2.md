# Input Validation, Phase 2 (Catalog and Purchasing) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Products, stock receipts, suppliers, procurement, vouchers and their Excel imports reject bad data.

**Architecture:** Reuse `Util/InputRules` in each service; reuse `utils/validation.ts` and `FieldError` in each form.

**Tech Stack:** Spring Boot 3.5.5, Java 17, JUnit + H2, React 18, TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-04-input-validation-design.md` (sections 4, 6, 7).

## Global Constraints

- Junior-level code, no comments, Vietnamese messages.
- Money whole VND, 0 to 1,000,000,000; selling price above 0; stock at most 100,000; receipt line quantity 1–10,000; 1–100 receipt lines; usage limit at most 100,000.
- Text limits follow the column: product name 255, SKU 64, part number 100, manufacturer 100, package 50, description 255; supplier name 200, zalo 200, notes 1000; stock reason 500.
- Supplier phone, when given, is 10 digits starting with 0.

## Review Focus

- Excel import must not be a way around any of these limits.
- Supplier phone with spaces is accepted and stored without them.
- Percent voucher keeps its 100 limit; fixed voucher gets the money limit.
- Receipt with 101 lines is refused.
- Stock adjustment that would pass 100,000 is refused and stock stays unchanged.

---

### Task 1: Backend rules

**Files:**
- Modify: `Services/product/{AdminProductValidator,AdminProductServiceImpl,StockReceiptServiceImpl,SupplierServiceImpl,ProductExcelServiceImpl,SupplierExcelServiceImpl,ReceiptExcelServiceImpl}.java`, `Services/order/ProcurementServiceImpl.java`, `Services/admin/VoucherServiceImpl.java`, `Util/InputRules.java`
- Test: `test/java/Api/CatalogInputApiTest.java`, `test/java/Services/product/AdminProductValidatorTest.java`

**Interfaces:**
- Produces: `InputRules.MAX_STOCK = 100000`, `MAX_RECEIPT_QUANTITY = 10000`.

- [ ] Write the tests, run them, see them fail.
- [ ] Implement. Run `./mvnw.cmd -q clean test`, expect all pass. Commit `feat(catalog): validate product and purchasing input`.

### Task 2: Forms

**Files:**
- Modify: `frontend/src/utils/validation.ts`, product form, stock receipt form, supplier page, procurement page, voucher page and their components.

- [ ] Errors under fields with the same limits; nothing sent while an error exists.
- [ ] `npm run build` succeeds. Commit `feat(ui): check catalog and purchasing input under each field`.
