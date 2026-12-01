package DTO;

public class ExcelImportResultDTO {
    private int created;
    private int updated;

    public ExcelImportResultDTO() {
    }

    public ExcelImportResultDTO(int created, int updated) {
        this.created = created;
        this.updated = updated;
    }

    public int getCreated() {
        return created;
    }

    public void setCreated(int created) {
        this.created = created;
    }

    public int getUpdated() {
        return updated;
    }

    public void setUpdated(int updated) {
        this.updated = updated;
    }
}
