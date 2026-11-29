package Exceptions;

import org.springframework.http.HttpStatus;

public enum ErrorCode {
    INVALID_CONFIRM_PASSWORD(1000,"The confirmation password does not match. Please try again!",HttpStatus.BAD_REQUEST),
    INVALID_PASSWORD_SYNTAX(1001,"Mật khẩu phải chứa ít nhất 1 chữ hoa, 1 chữ thường,1 chữ số và 1 kí tự đặc biệt(@,#,$,..)",HttpStatus.BAD_REQUEST),
    PASS_IS_DUPLICATED(1002, "Mật khẩu mới không được giống mất khẩu gần nhất", HttpStatus.BAD_REQUEST),
    OLD_PASS_IS_INVALID(1002, "Mật khẩu cũ không đúng", HttpStatus.BAD_REQUEST),
    NEW_PASS_IS_NOT_CONFIRMED(1002, "Mật khẩu xác nhận mới không chính xác", HttpStatus.BAD_REQUEST),
    USER_EXISTED(1002, "This email already exists", HttpStatus.BAD_REQUEST),
    USER_NOT_EXISTED(1002, "User is not existed", HttpStatus.BAD_REQUEST),
    USER_BANNED(1003, "Người dùng đã bị cấm", HttpStatus.BAD_REQUEST),
    OTP_EXISTED(1002, "OTP vừa gửi còn hiệu lực, vui lòng nhập OTP", HttpStatus.BAD_REQUEST),
    INVALID_OTP(1002, "OTP không tồn tại hoặc không còn hiệu lực", HttpStatus.BAD_REQUEST),
    INVALID_PASSWORD(1004, "Your password is incorrect", HttpStatus.BAD_REQUEST),
    PRODUCT_NOT_EXISTED(1005, "Product not exists", HttpStatus.BAD_REQUEST),
    PRODUCT_IMAGES_NOT_ENOUGH(1005, "Cần tải lên ít nhất 4 ảnh", HttpStatus.BAD_REQUEST),
    CART_NOT_EXISTED(1002, "Giỏ hàng không tồn tại", HttpStatus.BAD_REQUEST),
    INVALID_RATING(1002, "Hãy nhập đúng rating", HttpStatus.BAD_REQUEST),
    NOT_FOUND_MESSAGES(1002, "Chưa có đoạn tin nhắn!", HttpStatus.NOT_FOUND),
    CAN_NOT_RATING(1002, "Không được để trống rating", HttpStatus.BAD_REQUEST),
    USER_NOT_ENABLED(1003, "Your account is not verified yet. New verify link have been sent, pls check your email", HttpStatus.BAD_REQUEST),
    USER_NOT_ENABLED_NOT_EXPIRED(1003, "Your account is not verified yet. Pls check your mail to get verify link", HttpStatus.BAD_REQUEST),
    VERIFY_LINK_EXPIRED(1050, "Verify authenticate is expired!", HttpStatus.BAD_REQUEST),
    VERIFY_LINK_INVALID(1051, "Verify link is invalid", HttpStatus.BAD_REQUEST),
    CATEGORY_NOT_EXISTED(1005, "Category not exists", HttpStatus.BAD_REQUEST),
    CATEGORY_NAME_REQUIRED(2000, "Tên danh mục không được để trống", HttpStatus.BAD_REQUEST),
    CATEGORY_TOO_DEEP(2001, "Danh mục chỉ được tối đa 3 cấp", HttpStatus.BAD_REQUEST),
    CATEGORY_CYCLE(2002, "Không thể chọn chính nó hoặc danh mục con làm danh mục cha", HttpStatus.BAD_REQUEST),
    CATEGORY_HAS_CHILDREN(2003, "Danh mục còn danh mục con, không thể xóa", HttpStatus.BAD_REQUEST),
    CATEGORY_HAS_PRODUCTS(2004, "Danh mục còn sản phẩm, không thể xóa", HttpStatus.BAD_REQUEST),
    CART_ITEM_NOT_FOUND(3000, "Không tìm thấy sản phẩm trong giỏ hàng", HttpStatus.NOT_FOUND),
    CART_QUANTITY_INVALID(3001, "Số lượng phải lớn hơn hoặc bằng 1", HttpStatus.BAD_REQUEST),
    CART_QUANTITY_EXCEEDS_STOCK(3002, "Số lượng vượt quá tồn kho", HttpStatus.BAD_REQUEST),
    CART_EMPTY(4000, "Giỏ hàng đang trống", HttpStatus.BAD_REQUEST),
    OUT_OF_STOCK(4001, "Sản phẩm không đủ hàng trong kho", HttpStatus.BAD_REQUEST),
    INVALID_PHONE(4002, "Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0", HttpStatus.BAD_REQUEST),
    ORDER_NOT_FOUND(4003, "Không tìm thấy đơn hàng", HttpStatus.NOT_FOUND),
    ORDER_CANNOT_CANCEL(4004, "Chỉ được hủy đơn khi đơn đang chờ xác nhận", HttpStatus.BAD_REQUEST),
    INVALID_ORDER_STATUS(4005, "Không thể chuyển đơn sang trạng thái này", HttpStatus.BAD_REQUEST),
    INVALID_ORDER_INFO(4006, "Thiếu thông tin người nhận, địa chỉ hoặc phương thức thanh toán", HttpStatus.BAD_REQUEST),
    ORDER_NOT_BANK_TRANSFER(4007, "Đơn hàng này không thanh toán bằng chuyển khoản", HttpStatus.BAD_REQUEST),
    INVALID_PAYMENT_STATUS(4008, "Trạng thái thanh toán không hợp lệ", HttpStatus.BAD_REQUEST),
    OTP_TOO_MANY_ATTEMPTS(10000, "Bạn đã nhập sai OTP quá 5 lần, OTP đã bị hủy. Vui lòng yêu cầu OTP mới", HttpStatus.BAD_REQUEST),
    TOO_MANY_LOGIN_ATTEMPTS(10001, "Đăng nhập sai quá 5 lần, vui lòng thử lại sau 10 phút", HttpStatus.TOO_MANY_REQUESTS),
    INVALID_DASHBOARD_DAYS(11000, "Số ngày thống kê phải từ 1 đến 365", HttpStatus.BAD_REQUEST),
    CANNOT_BAN_ADMIN(11001, "Không thể khóa tài khoản quản trị viên", HttpStatus.BAD_REQUEST),
    CANNOT_BAN_SELF(11002, "Không thể tự khóa chính mình", HttpStatus.BAD_REQUEST),
    INVALID_USER_STATUS(11003, "Trạng thái người dùng phải là ACTIVE hoặc BANNED", HttpStatus.BAD_REQUEST),
    VNPAY_ORDER_INVALID(8000, "Đơn hàng không thể thanh toán bằng VNPay", HttpStatus.BAD_REQUEST),
    VNPAY_NOT_CONFIGURED(8001, "VNPay chưa được cấu hình", HttpStatus.BAD_REQUEST),
    REVIEW_NOT_FOUND(7000, "Không tìm thấy đánh giá", HttpStatus.NOT_FOUND),
    REVIEW_NOT_PURCHASED(7001, "Bạn chỉ được đánh giá sản phẩm đã nhận hàng", HttpStatus.BAD_REQUEST),
    REVIEW_ALREADY_EXISTS(7002, "Bạn đã đánh giá sản phẩm này rồi", HttpStatus.BAD_REQUEST),
    REVIEW_NOT_OWNER(7003, "Bạn chỉ được sửa hoặc xóa đánh giá của mình", HttpStatus.FORBIDDEN),
    PRODUCT_NOT_FOUND(5000, "Không tìm thấy sản phẩm", HttpStatus.NOT_FOUND),
    CATEGORY_NOT_FOUND(5001, "Không tìm thấy danh mục", HttpStatus.NOT_FOUND),
    INVALID_SORT(5002, "Giá trị sort không hợp lệ", HttpStatus.BAD_REQUEST),
    INVALID_PAGE_SIZE(5003, "size phải từ 1 đến 48", HttpStatus.BAD_REQUEST),
    INVALID_PAGE(5004, "page phải từ 0 trở lên", HttpStatus.BAD_REQUEST),
    PRODUCT_DATA_REQUIRED(6000, "Thiếu dữ liệu sản phẩm (phần data)", HttpStatus.BAD_REQUEST),
    PRODUCT_NAME_INVALID(6001, "Tên sản phẩm bắt buộc và tối đa 255 ký tự", HttpStatus.BAD_REQUEST),
    PRODUCT_SKU_REQUIRED(6002, "SKU là bắt buộc", HttpStatus.BAD_REQUEST),
    PRODUCT_SKU_DUPLICATED(6003, "SKU đã tồn tại", HttpStatus.CONFLICT),
    PRODUCT_PRICE_INVALID(6004, "Giá phải lớn hơn 0", HttpStatus.BAD_REQUEST),
    PRODUCT_QUANTITY_INVALID(6005, "Số lượng tồn phải lớn hơn hoặc bằng 0", HttpStatus.BAD_REQUEST),
    PRODUCT_DATASHEET_INVALID(6006, "Datasheet phải bắt đầu bằng http:// hoặc https://", HttpStatus.BAD_REQUEST),
    PRODUCT_ATTRIBUTE_INVALID(6007, "Thông số không hợp lệ hoặc bị trùng tên", HttpStatus.BAD_REQUEST),
    PRODUCT_MIN_ORDER_INVALID(6008, "Số lượng đặt tối thiểu phải lớn hơn hoặc bằng 1", HttpStatus.BAD_REQUEST),
    PRODUCT_IMAGE_INVALID(6009, "Ảnh không hợp lệ (chỉ jpg/png/webp, tối đa 5MB, 1-8 ảnh)", HttpStatus.BAD_REQUEST),
    PRODUCT_IMAGE_NOT_FOUND(6010, "Không tìm thấy ảnh của sản phẩm", HttpStatus.NOT_FOUND),
    PRODUCT_LAST_IMAGE(6011, "Không thể xóa ảnh cuối cùng của sản phẩm", HttpStatus.BAD_REQUEST),
    PRODUCT_IMAGE_UPLOAD_FAILED(6012, "Tải ảnh lên thất bại, thao tác đã được hủy", HttpStatus.INTERNAL_SERVER_ERROR),
    PRODUCT_PAGING_INVALID(6014, "page phải >= 0 và size phải từ 1 đến 100", HttpStatus.BAD_REQUEST),
    REVIEW_PAGING_INVALID(16000, "page phải >= 0 và size phải từ 1 đến 100", HttpStatus.BAD_REQUEST),
    GOOGLE_NOT_CONFIGURED(15000, "Đăng nhập Google chưa được cấu hình", HttpStatus.BAD_REQUEST),
    GOOGLE_TOKEN_INVALID(15001, "Token Google không hợp lệ", HttpStatus.BAD_REQUEST),
    GOOGLE_EMAIL_NOT_VERIFIED(15002, "Email Google chưa được xác minh", HttpStatus.BAD_REQUEST),
    ADDRESS_NOT_FOUND(14000, "Không tìm thấy địa chỉ", HttpStatus.NOT_FOUND),
    ADDRESS_LIMIT_REACHED(14001, "Mỗi tài khoản chỉ có tối đa 10 địa chỉ", HttpStatus.BAD_REQUEST),
    ADDRESS_INVALID_PHONE(14002, "Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0", HttpStatus.BAD_REQUEST),
    ADDRESS_INVALID_FIELD(14003, "Tên người nhận và địa chỉ không được để trống", HttpStatus.BAD_REQUEST),

    // Thông báo trong web
    NOTIFICATION_NOT_FOUND(13001, "Không tìm thấy thông báo", HttpStatus.NOT_FOUND),
    NOTIFICATION_PAGING_INVALID(13002, "page phải >= 0 và size phải >= 1", HttpStatus.BAD_REQUEST),
    MESSAGE_CONTENT_INVALID(12000, "Nội dung tin nhắn phải từ 1 đến 1000 ký tự và không được để trống", HttpStatus.BAD_REQUEST),
    MESSAGE_NO_ADMIN(12001, "Hiện chưa có quản trị viên để nhận tin nhắn", HttpStatus.BAD_REQUEST),
    CART_BELOW_MIN_ORDER(17000, "Số lượng phải lớn hơn hoặc bằng số lượng đặt tối thiểu của sản phẩm", HttpStatus.BAD_REQUEST),
    ORDER_BELOW_MIN_ORDER(17001, "Có sản phẩm trong giỏ chưa đạt số lượng đặt tối thiểu", HttpStatus.BAD_REQUEST),
    PRICE_TIER_INVALID(17002, "Bậc giá không hợp lệ (số lượng >= 2, không trùng, giá nhỏ hơn giá gốc và giảm dần)", HttpStatus.BAD_REQUEST),
    SETTING_INVALID(18000, "Giá trị cài đặt không hợp lệ (số phải >= 0)", HttpStatus.BAD_REQUEST),
    VOUCHER_NOT_FOUND(18001, "Không tìm thấy mã giảm giá", HttpStatus.NOT_FOUND),
    VOUCHER_INVALID(18002, "Thông tin mã giảm giá không hợp lệ", HttpStatus.BAD_REQUEST),
    VOUCHER_CODE_EXISTS(18003, "Mã giảm giá đã tồn tại", HttpStatus.CONFLICT),
    VOUCHER_NOT_APPLICABLE(18004, "Mã giảm giá không thể áp dụng cho đơn hàng này", HttpStatus.BAD_REQUEST),
    LATEST_REVIEW_LIMIT_INVALID(19000, "limit phải từ 1 đến 12", HttpStatus.BAD_REQUEST),
    STOCK_CHANGE_INVALID(20000, "Số lượng thay đổi tồn kho không hợp lệ", HttpStatus.BAD_REQUEST),
    STOCK_PAGING_INVALID(20001, "page phải >= 0 và size phải từ 1 đến 100", HttpStatus.BAD_REQUEST),
    STOCK_ADJUST_REASON_REQUIRED(20002, "Phải nhập lý do điều chỉnh kho", HttpStatus.BAD_REQUEST),
    STOCK_ADJUST_NEGATIVE(20003, "Điều chỉnh làm tồn kho bị âm", HttpStatus.BAD_REQUEST),
    STAFF_INFO_INVALID(20004, "Tên và email nhân viên không hợp lệ", HttpStatus.BAD_REQUEST),
    ROLE_INVALID(20005, "Vai trò không hợp lệ", HttpStatus.BAD_REQUEST),
    STAFF_EMAIL_EXISTED(20006, "Email đã được sử dụng", HttpStatus.CONFLICT),
    CANNOT_CHANGE_OWN_ROLE(20007, "Không thể tự đổi vai trò của chính mình", HttpStatus.BAD_REQUEST),
    CANNOT_CHANGE_ADMIN_ROLE(20008, "Không thể đổi vai trò của quản trị viên", HttpStatus.BAD_REQUEST),
    CANNOT_GRANT_ADMIN(20009, "Không thể cấp quyền quản trị viên", HttpStatus.BAD_REQUEST),
    PRODUCT_FIELD_FORBIDDEN(20010, "Bạn không có quyền sửa giá, ẩn hiện, danh mục hoặc SKU của sản phẩm", HttpStatus.FORBIDDEN),
<<<<<<< HEAD
    QUOTE_NOT_FOUND(22000, "Không tìm thấy báo giá", HttpStatus.NOT_FOUND),
    QUOTE_INFO_INVALID(22001, "Phải nhập tên khách hàng và ít nhất một dòng báo giá", HttpStatus.BAD_REQUEST),
    QUOTE_LINE_INVALID(22002, "Dòng báo giá không hợp lệ", HttpStatus.BAD_REQUEST),
    QUOTE_VALID_UNTIL_INVALID(22003, "Hạn báo giá phải sau thời điểm hiện tại", HttpStatus.BAD_REQUEST),
    QUOTE_NOT_EDITABLE(22004, "Báo giá đã lên đơn hoặc đã hủy, không sửa được", HttpStatus.CONFLICT),
    QUOTE_STATUS_INVALID(22005, "Trạng thái báo giá không cho phép thao tác này", HttpStatus.CONFLICT),
    QUOTE_EXPIRED_NEED_EXTEND(22006, "Báo giá đã hết hạn, phải gia hạn hạn báo giá", HttpStatus.BAD_REQUEST),
    QUOTE_CANNOT_ORDER(22007, "Chỉ báo giá nháp hoặc đã gửi còn hạn mới lên đơn được", HttpStatus.CONFLICT),
    QUOTE_PAGING_INVALID(22008, "page phải >= 0 và size phải từ 1 đến 100", HttpStatus.BAD_REQUEST),
    QUOTE_FILTER_INVALID(22009, "Trạng thái lọc báo giá không hợp lệ", HttpStatus.BAD_REQUEST),
    QUOTE_CUSTOMER_NOT_FOUND(22010, "Không tìm thấy khách hàng", HttpStatus.BAD_REQUEST);
=======
    SUPPLIER_NOT_FOUND(21000, "Không tìm thấy nhà cung cấp", HttpStatus.NOT_FOUND),
    SUPPLIER_NAME_REQUIRED(21001, "Phải nhập tên nhà cung cấp", HttpStatus.BAD_REQUEST),
    RECEIPT_NOT_FOUND(21002, "Không tìm thấy phiếu nhập", HttpStatus.NOT_FOUND),
    RECEIPT_LINES_REQUIRED(21003, "Phiếu nhập phải có ít nhất một dòng", HttpStatus.BAD_REQUEST),
    RECEIPT_LINE_INVALID(21004, "Dòng phiếu nhập không hợp lệ: số lượng phải > 0, giá nhập >= 0, phải chọn sản phẩm hoặc nhập tên sản phẩm mới", HttpStatus.BAD_REQUEST),
    RECEIPT_NOT_DRAFT(21005, "Chỉ sửa hoặc hoàn tất được phiếu nhập đang ở trạng thái nháp", HttpStatus.BAD_REQUEST),
    RECEIPT_CANCEL_FORBIDDEN(21006, "Chỉ quản trị viên được hủy phiếu nhập đã hoàn tất", HttpStatus.FORBIDDEN),
    RECEIPT_CANCEL_STOCK_INSUFFICIENT(21007, "Tồn kho hiện tại không đủ để hủy phiếu nhập", HttpStatus.BAD_REQUEST),
    RECEIPT_ALREADY_CANCELLED(21008, "Phiếu nhập đã bị hủy", HttpStatus.BAD_REQUEST),
    RECEIPT_LINKED_TO_ORDER(21009, "Phiếu nhập sinh từ hàng về của đơn hàng, không hủy được", HttpStatus.BAD_REQUEST),
    RECEIPT_SKU_EXISTED(21010, "SKU của sản phẩm mới đã tồn tại", HttpStatus.CONFLICT),
    RECEIPT_PAGING_INVALID(21011, "page phải >= 0 và size phải từ 1 đến 100", HttpStatus.BAD_REQUEST);
>>>>>>> feature/suppliers-receipts


    private final int code;
    private final String message;
    private final HttpStatus statusCode;

    ErrorCode(int code, String message, HttpStatus statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }

    public int getCode() {
        return code;
    }

    public String getMessage() {
        return message;
    }

    public HttpStatus getStatusCode() {
        return statusCode;
    }
}
