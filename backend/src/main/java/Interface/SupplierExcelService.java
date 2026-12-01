package Interface;

import DTO.ExcelImportResultDTO;
import org.springframework.web.multipart.MultipartFile;

public interface SupplierExcelService {
    byte[] buildTemplate();

    ExcelImportResultDTO importSuppliers(MultipartFile file);
}
