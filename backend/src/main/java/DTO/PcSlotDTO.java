package DTO;

import java.util.ArrayList;
import java.util.List;

public class PcSlotDTO {
    private String slot;
    private String label;
    private List<Integer> categoryIds = new ArrayList<>();

    public String getSlot() {
        return slot;
    }

    public void setSlot(String slot) {
        this.slot = slot;
    }

    public String getLabel() {
        return label;
    }

    public void setLabel(String label) {
        this.label = label;
    }

    public List<Integer> getCategoryIds() {
        return categoryIds;
    }

    public void setCategoryIds(List<Integer> categoryIds) {
        this.categoryIds = categoryIds;
    }
}
