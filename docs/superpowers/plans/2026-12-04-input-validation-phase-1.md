# Input Validation, Phase 1 (Quote and Counter Order) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quotes reject bad data, and counter orders can only be created from a quote, with the quote's customer, lines and prices.

**Architecture:** A shared `Util/InputRules` on the backend and `utils/validation.ts` on the frontend hold the same limits. Services stay the source of truth; the UI shows the same rules under each field.

**Tech Stack:** Spring Boot 3.5.5, Java 17, JUnit + H2, React 18, TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-04-input-validation-design.md` (sections 4, 5, 7). Phases 2 and 3 get their own plans.

## Global Constraints

- Junior-level code: plain `for`/`if`, no streams, no `var`, no records. No code comments.
- Person name 2–100; phone `^0[0-9]{9}$` after removing spaces; item name and address max 255, delivery address min 10; notes max 1000.
- Line quantity 1–999; 1–100 lines; money whole VND, 0 to 1,000,000,000 per field; selling price above 0; document total max 10,000,000,000; warranty 0–120; quote valid at most 90 days; shipping fee max 10,000,000.
- New error codes start at 31000. Messages in Vietnamese.
- Commits `type(scope): lowercase english subject`, no co-author.

## Review Focus

- Old quote without a phone, then ordered: refused with the phone message.
- Saved quote re-saved after the product price changed, same quantity: old price kept.
- Quote with a linked account updated with `customerId` null: account unlinked.
- Phone typed with spaces (`0912 345 678`): accepted and stored without spaces.
- Text longer than the column on any endpoint: 400, not 500.

---

### Task 1: Shared input rules and database errors

**Files:**
- Create: `backend/src/main/java/Util/InputRules.java`
- Modify: `backend/src/main/java/Exceptions/ErrorCode.java`, `GlobalExceptionHandler.java`
- Test: `backend/src/test/java/Util/InputRulesTest.java`

**Interfaces:**
- Produces: `static String requireText(String value, String label, int min, int max)`, `static String optionalText(String value, String label, int max)`, `static String requirePhone(String value)`, `static void requireQuantity(Integer value, int max, String label)`, `static void requireMoney(BigDecimal value, String label)`, `static void requirePositiveMoney(BigDecimal value, String label)`, `static void requireTotal(BigDecimal value)`.
- `ErrorCode.INPUT_INVALID(31000)`; phone failures use `INVALID_PHONE`.

- [ ] Write tests: each method accepts the boundary value and rejects the next one; `requirePhone("0912 345 678")` returns `0912345678`; money `10.5` rejected.
- [ ] Run `./mvnw.cmd -q clean test -Dtest=InputRulesTest`, expect failure.
- [ ] Implement; map `DataIntegrityViolationException` to 400 with code 31000.
- [ ] Run again, expect pass. Commit `feat(validation): add shared input rules`.

### Task 2: Quote rules

**Files:**
- Modify: `backend/src/main/java/Services/quote/QuoteServiceImpl.java`
- Test: `backend/src/test/java/Api/QuoteApiTest.java`

**Interfaces:**
- Consumes: `InputRules`.
- Produces: STOCK line price and warranty come from the product; update keeps the stored price when product and quantity are unchanged; update sets the customer to `request.customerId` (null unlinks) whenever `customerName` is sent.

- [ ] Write tests `rejectsBadCustomerInfo`, `rejectsBadLines` (quantity 1000, custom price 0, duplicate product, hidden product, 101 lines), `rejectsValidUntilTooFar` (91 days), `ignoresClientPriceForStockLine`, `keepsQuotedPriceUntilQuantityChanges`, `unlinksCustomer`, `storesPhoneWithoutSpaces`; update existing expectations that relied on a client price.
- [ ] Run `-Dtest=QuoteApiTest`, expect failures.
- [ ] Implement. Run again, expect pass. Commit `feat(quote): validate quote input and price from catalog`.

### Task 3: Counter order only from a quote

**Files:**
- Modify: `Services/order/CounterOrderServiceImpl.java`, `DTO/CounterOrderRequestDTO.java`, `Exceptions/ErrorCode.java`
- Delete: `DTO/CounterOrderLineDTO.java`
- Test: `Api/ApiTestBase.java`, `Api/CounterOrderApiTest.java` and every test that posts to `/api/admin/orders`

**Interfaces:**
- Produces: request is `{quoteId, shippingFee, depositAmount, depositMethod, needsAssembly, paymentMethod, pickupAtStore, shippingAddress, note}`; `quoteId` required (`COUNTER_ORDER_QUOTE_REQUIRED(31001)`). Customer and lines come from the quote.
- Pickup: shipping fee must be 0, `COD` refused. Delivery: address required, `CASH` refused (`COUNTER_ORDER_DELIVERY_INVALID(31002)`). Same combination check on update when pickup or payment changes.
- Test helper `String withQuote(String oldOrderJson)` in `ApiTestBase` saves a quote from the old-style JSON and returns the JSON with `quoteId`.

- [ ] Add tests `orderNeedsQuote`, `orderUsesQuoteLinesNotRequestLines`, `quoteWithoutPhoneCannotBeOrdered`, `pickupRefusesShippingFeeAndCod`, `deliveryRefusesCashAndShortAddress`.
- [ ] Run, expect failures. Implement. Move existing tests to `withQuote`.
- [ ] Run `./mvnw.cmd -q clean test`, expect all pass. Commit `feat(order): create counter orders only from a quote`.

### Task 4: Quote form errors

**Files:**
- Create: `frontend/src/utils/validation.ts`
- Modify: `components/FormField.tsx` (`error?: string`), `components/admin/CustomerSuggestField.tsx` (`error?: string`, `onBlur`), `components/admin/QuoteLinesEditor.tsx`, `pages/admin/AdminQuoteFormPage.tsx`

**Interfaces:**
- Produces: `checkName`, `checkPhone`, `checkText`, `checkQuantity`, `checkPrice`, `checkMoney`, each returning `''` when valid.

- [ ] Show errors under fields on blur and on save; do not send while any error exists.
- [ ] Editing name or phone after picking an account clears `customerId`.
- [ ] Adding a product already in the quote is impossible (popup already disables it).
- [ ] Run `npm run build`, expect success. Commit `feat(ui): show quote input errors under fields`.

### Task 5: Counter order form

**Files:**
- Modify: `pages/admin/AdminCounterOrderFormPage.tsx`, `types/counterOrder.ts`, `utils/counterOrderErrors.ts`
- Delete: `components/admin/CounterLinesEditor.tsx` if unused

- [ ] Customer and lines read-only, with a link back to the quote.
- [ ] Payment choices follow pickup or delivery; shipping fee fixed at 0 for pickup; deposit, address, fee errors under fields.
- [ ] Run `npm run build`, expect success. Commit `feat(ui): make order lines read only and check delivery input`.
