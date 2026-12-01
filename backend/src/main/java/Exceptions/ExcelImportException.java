package Exceptions;

import DTO.ExcelRowErrorDTO;

import java.util.ArrayList;
import java.util.List;

public class ExcelImportException extends AppException {
    private final List<ExcelRowErrorDTO> rows;

    public ExcelImportException(ErrorCode errorCode) {
        super(errorCode);
        this.rows = new ArrayList<>();
    }

    public ExcelImportException(ErrorCode errorCode, String message) {
        super(errorCode, message);
        this.rows = new ArrayList<>();
    }

    public ExcelImportException(ErrorCode errorCode, List<ExcelRowErrorDTO> rows) {
        super(errorCode);
        this.rows = rows;
    }

    public List<ExcelRowErrorDTO> getRows() {
        return rows;
    }
}
