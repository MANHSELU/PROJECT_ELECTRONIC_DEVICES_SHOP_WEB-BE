package DTO;

// Dữ liệu admin gửi lên khi tạo/sửa danh mục. Trường nào null thì không đổi (khi sửa)
public class CategoryRequestDTO {
    private String name;
    private String buildSlot;

    public String getBuildSlot() {
        return buildSlot;
    }

    public void setBuildSlot(String buildSlot) {
        this.buildSlot = buildSlot;
    }
    private Integer parentId;
    private Integer sortOrder;
    // Khi sửa: true nghĩa là chuyển danh mục về làm danh mục gốc
    private boolean moveToRoot;

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Integer getParentId() {
        return parentId;
    }

    public void setParentId(Integer parentId) {
        this.parentId = parentId;
    }

    public Integer getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(Integer sortOrder) {
        this.sortOrder = sortOrder;
    }

    public boolean isMoveToRoot() {
        return moveToRoot;
    }

    public void setMoveToRoot(boolean moveToRoot) {
        this.moveToRoot = moveToRoot;
    }
}
