package Mapper;

import DTO.SupplierDTO;
import Model.Supplier;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class SupplierMapper {

    public SupplierDTO toDTO(Supplier supplier) {
        SupplierDTO dto = new SupplierDTO();
        dto.setId(supplier.getId());
        dto.setName(supplier.getName());
        dto.setPhone(supplier.getPhone());
        dto.setZalo(supplier.getZalo());
        dto.setNote(supplier.getNote());
        dto.setIsActive(supplier.isActive());
        dto.setCreatedAt(supplier.getCreatedAt());
        return dto;
    }

    public List<SupplierDTO> toDTOList(List<Supplier> suppliers) {
        List<SupplierDTO> result = new ArrayList<>();
        for (Supplier supplier : suppliers) {
            result.add(toDTO(supplier));
        }
        return result;
    }
}
