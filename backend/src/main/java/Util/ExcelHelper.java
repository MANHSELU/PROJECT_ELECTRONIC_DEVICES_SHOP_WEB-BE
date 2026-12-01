package Util;

import DTO.ExcelRowErrorDTO;
import Exceptions.ErrorCode;
import Exceptions.ExcelImportException;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Component
public class ExcelHelper {
    public static final String CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    private static final long MAX_FILE_SIZE = 5L * 1024 * 1024;
    private static final int MAX_DATA_ROWS = 1000;
    private static final int COLUMN_WIDTH = 24 * 256;

    public Workbook openWorkbook(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ExcelImportException(ErrorCode.EXCEL_FILE_INVALID, "Chưa chọn file Excel");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ExcelImportException(ErrorCode.EXCEL_FILE_INVALID, "File Excel vượt quá 5MB");
        }
        String fileName = file.getOriginalFilename();
        if (fileName == null || !fileName.toLowerCase().endsWith(".xlsx")) {
            throw new ExcelImportException(ErrorCode.EXCEL_FILE_INVALID, "Chỉ nhận file Excel .xlsx");
        }
        try {
            return new XSSFWorkbook(file.getInputStream());
        } catch (Exception e) {
            throw new ExcelImportException(ErrorCode.EXCEL_FILE_INVALID, "Không đọc được file Excel");
        }
    }

    public List<Row> readDataRows(Workbook workbook, String[] titles) {
        Sheet sheet = workbook.getSheetAt(0);
        checkHeader(sheet, titles);
        List<Row> rows = new ArrayList<>();
        for (int i = 1; i <= sheet.getLastRowNum(); i++) {
            Row row = sheet.getRow(i);
            if (isBlankRow(row, titles.length)) {
                continue;
            }
            rows.add(row);
            if (rows.size() > MAX_DATA_ROWS) {
                throw new ExcelImportException(ErrorCode.EXCEL_TOO_MANY_ROWS);
            }
        }
        if (rows.isEmpty()) {
            throw new ExcelImportException(ErrorCode.EXCEL_FILE_INVALID, "File Excel không có dòng dữ liệu nào");
        }
        return rows;
    }

    private void checkHeader(Sheet sheet, String[] titles) {
        Row header = sheet.getRow(0);
        if (header == null) {
            throw new ExcelImportException(ErrorCode.EXCEL_FILE_INVALID, "File Excel thiếu dòng tiêu đề");
        }
        for (int i = 0; i < titles.length; i++) {
            String title = readText(header, i);
            if (!title.equalsIgnoreCase(titles[i])) {
                throw new ExcelImportException(ErrorCode.EXCEL_FILE_INVALID,
                        "Dòng tiêu đề không đúng file mẫu, cột " + (i + 1) + " phải là \"" + titles[i] + "\"");
            }
        }
    }

    private boolean isBlankRow(Row row, int columnCount) {
        if (row == null) {
            return true;
        }
        for (int i = 0; i < columnCount; i++) {
            if (!readText(row, i).isEmpty()) {
                return false;
            }
        }
        return true;
    }

    public String readText(Row row, int column) {
        Cell cell = row.getCell(column);
        if (cell == null) {
            return "";
        }
        CellType type = cell.getCellType();
        if (type == CellType.FORMULA) {
            type = cell.getCachedFormulaResultType();
        }
        if (type == CellType.STRING) {
            return cell.getStringCellValue().trim();
        }
        if (type == CellType.NUMERIC) {
            BigDecimal number = BigDecimal.valueOf(cell.getNumericCellValue());
            return number.stripTrailingZeros().toPlainString();
        }
        if (type == CellType.BOOLEAN) {
            if (cell.getBooleanCellValue()) {
                return "true";
            }
            return "false";
        }
        return "";
    }

    public String readRequiredText(Row row, int column, String title, int maxLength, List<String> problems) {
        String text = readText(row, column);
        if (text.isEmpty()) {
            problems.add("Thiếu " + title);
            return text;
        }
        if (text.length() > maxLength) {
            problems.add(title + " tối đa " + maxLength + " ký tự");
        }
        return text;
    }

    public String readOptionalText(Row row, int column, String title, int maxLength, List<String> problems) {
        String text = readText(row, column);
        if (text.isEmpty()) {
            return null;
        }
        if (text.length() > maxLength) {
            problems.add(title + " tối đa " + maxLength + " ký tự");
        }
        return text;
    }

    public BigDecimal parseNumber(String text) {
        String cleanText = text.replace(" ", "");
        try {
            return new BigDecimal(cleanText);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    public Integer parseInteger(String text) {
        String cleanText = text.replace(" ", "");
        try {
            return Integer.parseInt(cleanText);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    public void addRowError(List<ExcelRowErrorDTO> errors, Row row, List<String> problems) {
        if (problems.isEmpty()) {
            return;
        }
        int excelRowNumber = row.getRowNum() + 1;
        errors.add(new ExcelRowErrorDTO(excelRowNumber, String.join("; ", problems)));
    }

    public void throwIfHasErrors(List<ExcelRowErrorDTO> errors) {
        if (!errors.isEmpty()) {
            throw new ExcelImportException(ErrorCode.EXCEL_ROWS_INVALID, errors);
        }
    }

    public Sheet createSheetWithHeader(Workbook workbook, String sheetName, String[] titles) {
        Sheet sheet = workbook.createSheet(sheetName);
        CellStyle headerStyle = createHeaderStyle(workbook);
        Row header = sheet.createRow(0);
        for (int i = 0; i < titles.length; i++) {
            Cell cell = header.createCell(i);
            cell.setCellValue(titles[i]);
            cell.setCellStyle(headerStyle);
            sheet.setColumnWidth(i, COLUMN_WIDTH);
        }
        return sheet;
    }

    private CellStyle createHeaderStyle(Workbook workbook) {
        Font font = workbook.createFont();
        font.setBold(true);
        CellStyle style = workbook.createCellStyle();
        style.setFont(font);
        return style;
    }

    public void writeTextCell(Row row, int column, String value) {
        Cell cell = row.createCell(column);
        cell.setCellValue(value);
    }

    public void writeNumberCell(Row row, int column, double value) {
        Cell cell = row.createCell(column);
        cell.setCellValue(value);
    }

    public byte[] toBytes(Workbook workbook) {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        try {
            workbook.write(output);
            workbook.close();
        } catch (IOException e) {
            throw new IllegalStateException("Không tạo được file Excel", e);
        }
        return output.toByteArray();
    }

    public void closeQuietly(Workbook workbook) {
        try {
            workbook.close();
        } catch (IOException e) {
            return;
        }
    }

    public ResponseEntity<byte[]> buildDownload(byte[] content, String fileName) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(CONTENT_TYPE));
        headers.set(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"");
        return ResponseEntity.ok().headers(headers).body(content);
    }
}
