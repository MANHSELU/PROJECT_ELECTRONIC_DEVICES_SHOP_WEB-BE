package DTO;

import java.util.List;

// Một thông số dùng để lọc cùng các giá trị của nó
public class AttributeFilterDTO {
    private String name;
    private List<FilterValueDTO> values;

    public AttributeFilterDTO(String name, List<FilterValueDTO> values) {
        this.name = name;
        this.values = values;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public List<FilterValueDTO> getValues() {
        return values;
    }

    public void setValues(List<FilterValueDTO> values) {
        this.values = values;
    }
}
