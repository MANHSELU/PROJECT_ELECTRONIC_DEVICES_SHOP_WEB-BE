package DTO;

import java.util.ArrayList;
import java.util.List;

public class PcBuildCheckRequestDTO {
    private List<PcBuildItemDTO> items = new ArrayList<>();

    public List<PcBuildItemDTO> getItems() {
        return items;
    }

    public void setItems(List<PcBuildItemDTO> items) {
        this.items = items;
    }
}
