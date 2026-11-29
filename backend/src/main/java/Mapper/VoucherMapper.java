package Mapper;

import DTO.ActiveVoucherDTO;
import DTO.VoucherDTO;
import DTO.VoucherPageDTO;
import Model.Voucher;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class VoucherMapper {

    public VoucherDTO toDTO(Voucher voucher) {
        VoucherDTO dto = new VoucherDTO();
        dto.setId(voucher.getId());
        dto.setCode(voucher.getCode());
        dto.setType(voucher.getType());
        dto.setValue(voucher.getValue());
        dto.setMinOrderAmount(voucher.getMinOrderAmount());
        dto.setMaxDiscount(voucher.getMaxDiscount());
        dto.setStartAt(voucher.getStartAt());
        dto.setEndAt(voucher.getEndAt());
        dto.setUsageLimit(voucher.getUsageLimit());
        dto.setUsedCount(voucher.getUsedCount());
        dto.setIsActive(voucher.isActive());
        return dto;
    }

    public VoucherPageDTO toPageDTO(Page<Voucher> voucherPage) {
        List<VoucherDTO> items = new ArrayList<>();
        for (Voucher voucher : voucherPage.getContent()) {
            items.add(toDTO(voucher));
        }
        VoucherPageDTO dto = new VoucherPageDTO();
        dto.setItems(items);
        dto.setPage(voucherPage.getNumber());
        dto.setSize(voucherPage.getSize());
        dto.setTotalElements(voucherPage.getTotalElements());
        dto.setTotalPages(voucherPage.getTotalPages());
        return dto;
    }

    public ActiveVoucherDTO toActiveDTO(Voucher voucher) {
        ActiveVoucherDTO dto = new ActiveVoucherDTO();
        dto.setCode(voucher.getCode());
        dto.setType(voucher.getType());
        dto.setValue(voucher.getValue());
        dto.setMinOrderAmount(voucher.getMinOrderAmount());
        dto.setMaxDiscount(voucher.getMaxDiscount());
        dto.setEndAt(voucher.getEndAt());
        return dto;
    }
}
