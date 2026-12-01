package Interface;

import DTO.ExcelImportResultDTO;
import org.springframework.web.multipart.MultipartFile;

public interface ProductExcelService {
    byte[] buildTemplate();

    ExcelImportResultDTO importProducts(MultipartFile file);
}
