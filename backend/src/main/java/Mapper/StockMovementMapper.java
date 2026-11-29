package Mapper;

import DTO.StockMovementDTO;
import DTO.StockMovementPageDTO;
import Model.StockMovement;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class StockMovementMapper {

    public StockMovementDTO toDTO(StockMovement movement) {
        StockMovementDTO dto = new StockMovementDTO();
        dto.setId(movement.getId());
        dto.setType(movement.getType());
        dto.setQuantityChange(movement.getQuantityChange());
        dto.setQuantityAfter(movement.getQuantityAfter());
        dto.setReason(movement.getReason());
        dto.setRefType(movement.getRefType());
        dto.setRefId(movement.getRefId());
        if (movement.getCreatedBy() != null) {
            dto.setCreatedBy(movement.getCreatedBy().getUser_name());
        }
        dto.setCreatedAt(movement.getCreatedAt());
        return dto;
    }

    public StockMovementPageDTO toPageDTO(Page<StockMovement> movementPage) {
        List<StockMovementDTO> items = new ArrayList<>();
        for (StockMovement movement : movementPage.getContent()) {
            items.add(toDTO(movement));
        }
        StockMovementPageDTO dto = new StockMovementPageDTO();
        dto.setItems(items);
        dto.setPage(movementPage.getNumber());
        dto.setSize(movementPage.getSize());
        dto.setTotalElements(movementPage.getTotalElements());
        dto.setTotalPages(movementPage.getTotalPages());
        return dto;
    }
}
