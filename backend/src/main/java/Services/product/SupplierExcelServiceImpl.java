package Services.product;

import Util.OrderStatusRules;
import DTO.ExcelImportResultDTO;
import DTO.ExcelRowErrorDTO;
import DTO.SupplierRequestDTO;
import Interface.SupplierExcelService;
import Model.Supplier;
import Repository.product.SupplierRepository;
import Util.ExcelHelper;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class SupplierExcelServiceImpl implements SupplierExcelService {
    private static final String[] TITLES = {"Tên", "Số điện thoại", "Zalo", "Ghi chú"};
    private static final int COL_NAME = 0;
    private static final int COL_PHONE = 1;
    private static final int COL_ZALO = 2;
    private static final int COL_NOTE = 3;

    @Autowired
    private SupplierRepository supplierRepository;
    @Autowired
    private ExcelHelper excelHelper;

    @Override
    public byte[] buildTemplate() {
        XSSFWorkbook workbook = new XSSFWorkbook();
        Sheet sheet = excelHelper.createSheetWithHeader(workbook, "Nhà cung cấp", TITLES);
        Row row = sheet.createRow(1);
        excelHelper.writeTextCell(row, COL_NAME, "Công ty linh kiện ví dụ");
        excelHelper.writeTextCell(row, COL_PHONE, "0901234567");
        excelHelper.writeTextCell(row, COL_ZALO, "0901234567");
        excelHelper.writeTextCell(row, COL_NOTE, "Giao hàng trong ngày");
        return excelHelper.toBytes(workbook);
    }

    @Override
    @Transactional
    public ExcelImportResultDTO importSuppliers(MultipartFile file) {
        Workbook workbook = excelHelper.openWorkbook(file);
        List<SupplierRequestDTO> items;
        try {
            List<Row> rows = excelHelper.readDataRows(workbook, TITLES);
            items = parseAllRows(rows);
        } finally {
            excelHelper.closeQuietly(workbook);
        }
        return saveAll(items);
    }

    private List<SupplierRequestDTO> parseAllRows(List<Row> rows) {
        List<ExcelRowErrorDTO> errors = new ArrayList<>();
        List<SupplierRequestDTO> items = new ArrayList<>();
        Set<String> usedNames = new HashSet<>();
        for (Row row : rows) {
            List<String> problems = new ArrayList<>();
            SupplierRequestDTO item = new SupplierRequestDTO();
            item.setName(excelHelper.readRequiredText(row, COL_NAME, "Tên", 200, problems));
            item.setPhone(readPhone(row, problems));
            item.setZalo(excelHelper.readOptionalText(row, COL_ZALO, "Zalo", 200, problems));
            item.setNote(excelHelper.readOptionalText(row, COL_NOTE, "Ghi chú", 1000, problems));
            checkDuplicateName(item.getName(), usedNames, problems);
            excelHelper.addRowError(errors, row, problems);
            items.add(item);
        }
        excelHelper.throwIfHasErrors(errors);
        return items;
    }

    private String readPhone(Row row, List<String> problems) {
        String phone = excelHelper.readOptionalText(row, COL_PHONE, "Số điện thoại", 30, problems);
        if (phone == null || phone.trim().isEmpty()) {
            return phone;
        }
        String digits = phone.replaceAll("\\s", "");
        if (!OrderStatusRules.isValidPhone(digits)) {
            problems.add("Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0");
        }
        return digits;
    }

    private void checkDuplicateName(String name, Set<String> usedNames, List<String> problems) {
        if (name.isEmpty()) {
            return;
        }
        String key = name.toLowerCase();
        if (usedNames.contains(key)) {
            problems.add("Tên " + name + " bị trùng với dòng khác trong file");
        }
        usedNames.add(key);
    }

    private ExcelImportResultDTO saveAll(List<SupplierRequestDTO> items) {
        Map<String, Supplier> suppliersByName = loadSuppliersByName();
        int created = 0;
        int updated = 0;
        for (SupplierRequestDTO item : items) {
            Supplier supplier = suppliersByName.get(item.getName().toLowerCase());
            if (supplier == null) {
                supplier = createEmptySupplier(item.getName());
                created++;
            } else {
                updated++;
            }
            applyItem(supplier, item);
            supplierRepository.save(supplier);
        }
        return new ExcelImportResultDTO(created, updated);
    }

    private Map<String, Supplier> loadSuppliersByName() {
        Map<String, Supplier> result = new HashMap<>();
        for (Supplier supplier : supplierRepository.findAll()) {
            if (supplier.getName() != null) {
                result.put(supplier.getName().trim().toLowerCase(), supplier);
            }
        }
        return result;
    }

    private Supplier createEmptySupplier(String name) {
        Supplier supplier = new Supplier();
        supplier.setName(name);
        supplier.setActive(true);
        supplier.setCreatedAt(LocalDateTime.now());
        return supplier;
    }

    private void applyItem(Supplier supplier, SupplierRequestDTO item) {
        supplier.setName(item.getName());
        if (item.getPhone() != null) {
            supplier.setPhone(item.getPhone());
        }
        if (item.getZalo() != null) {
            supplier.setZalo(item.getZalo());
        }
        if (item.getNote() != null) {
            supplier.setNote(item.getNote());
        }
    }
}
