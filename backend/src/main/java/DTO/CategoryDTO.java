package DTO;

import java.util.ArrayList;
import java.util.List;

public class CategoryDTO {
    private int id;
    private String name;
    private String slug;
    private String buildSlot;
    private List<CategoryDTO> children = new ArrayList<>();

    public String getBuildSlot() {
        return buildSlot;
    }

    public void setBuildSlot(String buildSlot) {
        this.buildSlot = buildSlot;
    }

    public CategoryDTO(int id, String name, String slug) {
        this.id = id;
        this.name = name;
        this.slug = slug;
    }

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getSlug() {
        return slug;
    }

    public void setSlug(String slug) {
        this.slug = slug;
    }

    public List<CategoryDTO> getChildren() {
        return children;
    }

    public void setChildren(List<CategoryDTO> children) {
        this.children = children;
    }
}
