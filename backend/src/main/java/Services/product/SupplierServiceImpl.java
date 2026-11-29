package Services.product;

import DTO.SupplierDTO;
import DTO.SupplierRequestDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.SupplierService;
import Mapper.SupplierMapper;
import Model.Supplier;
import Repository.product.SupplierRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class SupplierServiceImpl implements SupplierService {
    @Autowired
    private SupplierRepository supplierRepository;
    @Autowired
    private SupplierMapper supplierMapper;

    @Override
    @Transactional(readOnly = true)
    public List<SupplierDTO> getSuppliers(String keyword, boolean activeOnly) {
        String searchText = "";
        if (keyword != null) {
            searchText = keyword.trim();
        }
        List<Supplier> suppliers = supplierRepository.search(searchText, activeOnly);
        return supplierMapper.toDTOList(suppliers);
    }

    @Override
    @Transactional(readOnly = true)
    public SupplierDTO getSupplier(int id) {
        return supplierMapper.toDTO(findSupplier(id));
    }

    @Override
    @Transactional
    public SupplierDTO createSupplier(SupplierRequestDTO request) {
        if (request == null || isBlank(request.getName())) {
            throw new AppException(ErrorCode.SUPPLIER_NAME_REQUIRED);
        }
        Supplier supplier = new Supplier();
        supplier.setName(request.getName().trim());
        supplier.setPhone(trimOrNull(request.getPhone()));
        supplier.setZalo(trimOrNull(request.getZalo()));
        supplier.setNote(trimOrNull(request.getNote()));
        if (request.getIsActive() != null) {
            supplier.setActive(request.getIsActive());
        } else {
            supplier.setActive(true);
        }
        supplier.setCreatedAt(LocalDateTime.now());
        supplierRepository.save(supplier);
        return supplierMapper.toDTO(supplier);
    }

    @Override
    @Transactional
    public SupplierDTO updateSupplier(int id, SupplierRequestDTO request) {
        Supplier supplier = findSupplier(id);
        if (request == null) {
            return supplierMapper.toDTO(supplier);
        }
        if (request.getName() != null) {
            if (isBlank(request.getName())) {
                throw new AppException(ErrorCode.SUPPLIER_NAME_REQUIRED);
            }
            supplier.setName(request.getName().trim());
        }
        if (request.getPhone() != null) {
            supplier.setPhone(trimOrNull(request.getPhone()));
        }
        if (request.getZalo() != null) {
            supplier.setZalo(trimOrNull(request.getZalo()));
        }
        if (request.getNote() != null) {
            supplier.setNote(trimOrNull(request.getNote()));
        }
        if (request.getIsActive() != null) {
            supplier.setActive(request.getIsActive());
        }
        supplierRepository.save(supplier);
        return supplierMapper.toDTO(supplier);
    }

    private Supplier findSupplier(int id) {
        Supplier supplier = supplierRepository.findById(id).orElse(null);
        if (supplier == null) {
            throw new AppException(ErrorCode.SUPPLIER_NOT_FOUND);
        }
        return supplier;
    }

    private boolean isBlank(String text) {
        return text == null || text.trim().isEmpty();
    }

    private String trimOrNull(String text) {
        if (text == null) {
            return null;
        }
        String trimmed = text.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        return trimmed;
    }
}
