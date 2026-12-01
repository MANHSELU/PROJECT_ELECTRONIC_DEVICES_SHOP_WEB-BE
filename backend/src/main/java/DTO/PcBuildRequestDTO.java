package DTO;

import java.util.ArrayList;
import java.util.List;

public class PcBuildRequestDTO {
    private String name;
    private String note;
    private Boolean template;
    private List<PcBuildItemDTO> items = new ArrayList<>();

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public Boolean getTemplate() {
        return template;
    }

    public void setTemplate(Boolean template) {
        this.template = template;
    }

    public List<PcBuildItemDTO> getItems() {
        return items;
    }

    public void setItems(List<PcBuildItemDTO> items) {
        this.items = items;
    }
}
