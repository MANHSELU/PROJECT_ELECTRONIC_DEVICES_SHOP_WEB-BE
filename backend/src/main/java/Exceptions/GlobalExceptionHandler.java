package Exceptions;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(AppException.class)
    public ResponseEntity<?> handleApp(AppException ex) {
        ErrorCode code = ex.getErrorCode();
        return ResponseEntity.status(code.getStatusCode())
                .body(Map.of("code", code.getCode(), "message", ex.getMessage()));
    }

    @ExceptionHandler(ExcelImportException.class)
    public ResponseEntity<?> handleExcelImport(ExcelImportException ex) {
        ErrorCode code = ex.getErrorCode();
        Map<String, Object> body = new HashMap<>();
        body.put("code", code.getCode());
        body.put("message", ex.getMessage());
        body.put("rows", ex.getRows());
        return ResponseEntity.status(code.getStatusCode()).body(body);
    }

    // Chưa đăng nhập thì trả 401, đã đăng nhập nhưng sai quyền thì trả 403
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<?> handleDenied(AccessDeniedException ex) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth instanceof AnonymousAuthenticationToken) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        return ResponseEntity.status(403).body(Map.of("message", "Forbidden"));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<?> handleData(DataIntegrityViolationException ex) {
        ex.printStackTrace();
        ErrorCode code = ErrorCode.INPUT_INVALID;
        return ResponseEntity.status(code.getStatusCode())
                .body(Map.of("code", code.getCode(), "message", code.getMessage()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> handleOther(Exception ex) {
        ex.printStackTrace();
        return ResponseEntity.status(500).body(Map.of("message", "Internal server error"));
    }
}
