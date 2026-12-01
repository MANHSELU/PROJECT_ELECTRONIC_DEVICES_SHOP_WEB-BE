package Interface;

import DTO.ReceiptImportLineDTO;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface ReceiptExcelService {
    byte[] buildTemplate();

    List<ReceiptImportLineDTO> parseLines(MultipartFile file);
}
