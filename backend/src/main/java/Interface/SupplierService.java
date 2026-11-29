package Interface;

import DTO.SupplierDTO;
import DTO.SupplierRequestDTO;

import java.util.List;

public interface SupplierService {
    List<SupplierDTO> getSuppliers(String keyword, boolean activeOnly);

    SupplierDTO getSupplier(int id);

    SupplierDTO createSupplier(SupplierRequestDTO request);

    SupplierDTO updateSupplier(int id, SupplierRequestDTO request);
}
