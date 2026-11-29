package DTO;

import java.time.LocalDate;
import java.util.List;

public class StockReceiptRequestDTO {
    private Integer supplierId;
    private LocalDate receivedDate;
    private String note;
    private List<StockReceiptLineRequestDTO> lines;

    public StockReceiptRequestDTO() {
    }

    public Integer getSupplierId() {
        return supplierId;
    }

    public void setSupplierId(Integer supplierId) {
        this.supplierId = supplierId;
    }

    public LocalDate getReceivedDate() {
        return receivedDate;
    }

    public void setReceivedDate(LocalDate receivedDate) {
        this.receivedDate = receivedDate;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public List<StockReceiptLineRequestDTO> getLines() {
        return lines;
    }

    public void setLines(List<StockReceiptLineRequestDTO> lines) {
        this.lines = lines;
    }
}
