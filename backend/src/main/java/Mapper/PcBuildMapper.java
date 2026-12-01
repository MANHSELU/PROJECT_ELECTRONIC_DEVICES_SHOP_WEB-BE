package Mapper;

import DTO.PcBuildDTO;
import DTO.PcBuildLineDTO;
import DTO.PcPartDTO;
import DTO.PcSlotDTO;
import Model.BuildSlot;
import Model.Images;
import Model.PcBuild;
import Model.PcBuildLine;
import Model.Products;
import Services.pcbuild.PcPartInfo;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class PcBuildMapper {
    public PcSlotDTO toSlotDTO(BuildSlot slot, List<Integer> categoryIds) {
        PcSlotDTO dto = new PcSlotDTO();
        dto.setSlot(slot.name());
        dto.setLabel(slot.getLabel());
        dto.setCategoryIds(categoryIds);
        return dto;
    }

    public PcPartDTO toPartDTO(PcPartInfo part, boolean compatible, String reason) {
        Products product = part.getProduct();
        PcPartDTO dto = new PcPartDTO();
        dto.setProductId(product.getProduct_id());
        dto.setName(product.getProduct_name());
        dto.setSku(product.getSku());
        dto.setPrice(part.getPrice());
        dto.setStock(product.getQuantity());
        dto.setImageUrl(getFirstImageUrl(product));
        dto.setAttributes(part.getAttributes());
        dto.setCompatible(compatible);
        dto.setReason(reason);
        return dto;
    }

    public PcBuildLineDTO toLineDTO(PcBuildLine line, BuildSlot slot) {
        Products product = line.getProduct();
        PcBuildLineDTO dto = new PcBuildLineDTO();
        dto.setProductId(product.getProduct_id());
        dto.setName(product.getProduct_name());
        dto.setSku(product.getSku());
        if (slot != null) {
            dto.setSlot(slot.name());
        }
        dto.setQuantity(line.getQuantity());
        dto.setPrice(product.getProduct_price());
        dto.setStock(product.getQuantity());
        dto.setActive(product.isIs_active());
        return dto;
    }

    public PcBuildDTO toBuildDTO(PcBuild build, List<PcBuildLineDTO> lines, boolean canEdit) {
        PcBuildDTO dto = new PcBuildDTO();
        dto.setId(build.getId());
        dto.setName(build.getName());
        dto.setNote(build.getNote());
        dto.setTemplate(build.isTemplateBuild());
        if (build.getCreatedBy() != null) {
            dto.setCreatedById(build.getCreatedBy().getUser_id());
            dto.setCreatedByName(build.getCreatedBy().getUser_name());
        }
        dto.setCreatedAt(build.getCreatedAt());
        dto.setUpdatedAt(build.getUpdatedAt());
        dto.setCanEdit(canEdit);
        dto.setLines(lines);
        BigDecimal total = BigDecimal.ZERO;
        for (PcBuildLineDTO line : lines) {
            if (line.getPrice() != null) {
                total = total.add(line.getPrice().multiply(BigDecimal.valueOf(line.getQuantity())));
            }
        }
        dto.setTotal(total);
        return dto;
    }

    private String getFirstImageUrl(Products product) {
        List<Images> images = product.getImages();
        if (images == null || images.isEmpty()) {
            return null;
        }
        return images.get(0).getImg_url();
    }
}
