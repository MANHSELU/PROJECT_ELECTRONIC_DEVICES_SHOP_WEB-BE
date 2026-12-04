# Input Validation, Phase 3 (Cash, Warranty, Accounts, Settings, Web Order) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The remaining forms reject bad data, and the order edit form only offers valid payment choices.

**Architecture:** Reuse `Util/InputRules` and `utils/validation.ts`.

**Tech Stack:** Spring Boot 3.5.5, Java 17, JUnit + H2, React 18, TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-04-input-validation-design.md` (sections 4, 6, 7).

## Global Constraints

- Junior-level code, no comments, Vietnamese messages.
- Person name 2–100; phone 10 digits starting with 0; email max 100; delivery address 10–255; notes and reasons max 1000.
- Opening cash max 1,000,000,000. Counted cash and a single receipt max 10,000,000,000, because a shift or an order can exceed 1 billion.
- Shipping fee setting max 10,000,000; free ship threshold max 1,000,000,000; low stock 0–1000; bank account digits only.

## Review Focus

- A shift that collected more than 1 billion can still be closed.
- An old address shorter than 10 characters can still be used to order.
- Clearing the phone in the profile is allowed.
- Empty bank account in settings is allowed.
- Money with decimals is refused.

---

### Task 1: Backend rules

**Files:**
- Modify: `Services/cash/{CashShiftServiceImpl,PaymentReceiptServiceImpl}.java`, `Services/warranty/WarrantyServiceImpl.java`, `Services/admin/{AdminUserServiceImpl,SettingsServiceImpl}.java`, `Services/user/{RegisterServices,UserServiceImpl,AddressServiceImpl}.java`, `Services/order/OrderServiceImpl.java`
- Test: `test/java/Api/AccountInputApiTest.java`

- [ ] Write tests, see them fail, implement, run all tests. Commit `feat(account): validate cash, warranty, account and settings input`.

### Task 2: Forms

- [ ] Same limits under fields on shift, receipt, warranty, staff, register, profile, address, checkout and settings forms.
- [ ] Order edit form offers only payment methods that match pickup or delivery.
- [ ] `npm run build` succeeds. Commit `feat(ui): check cash, warranty and account input`.

### Task 3: Spec update

- [ ] Record the cash limits above in the spec. Commit `docs(spec): record cash limits`.
