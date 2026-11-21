package Exceptions;

public class AppException extends RuntimeException{
        private final ErrorCode errorCode;

    public AppException( ErrorCode errorCode) {
        super(errorCode.getMessage()); // truyền messasage cho RuntimeException để khi mà try catch thì e.getMessage là lấy được lỗi từ ErrorCode
        this.errorCode = errorCode;
    }
    // Dùng khi cần thông báo lỗi cụ thể hơn thông báo mặc định của ErrorCode
    public AppException(ErrorCode errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }
    public ErrorCode getErrorCode() {
        return errorCode;
    }

}
