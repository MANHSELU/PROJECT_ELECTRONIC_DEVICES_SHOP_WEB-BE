package Mapper;

import DTO.PriceTierDTO;
import Model.PriceTier;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class PriceTierMapper {

    // Đổi danh sách bậc giá sang DTO (giữ nguyên thứ tự)
    public List<PriceTierDTO> toDTOList(List<PriceTier> tiers) {
        List<PriceTierDTO> result = new ArrayList<>();
        for (PriceTier tier : tiers) {
            result.add(new PriceTierDTO(tier.getMinQty(), tier.getUnitPrice()));
        }
        return result;
    }
}
