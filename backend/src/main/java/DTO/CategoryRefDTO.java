package DTO;

// Thông tin ngắn gọn của danh mục (id + tên)
public class CategoryRefDTO {
    private int id;
    private String name;

    public CategoryRefDTO(int id, String name) {
        this.id = id;
        this.name = name;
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
}
