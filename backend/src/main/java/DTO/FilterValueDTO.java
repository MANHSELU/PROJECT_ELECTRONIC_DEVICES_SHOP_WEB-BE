package DTO;

// Một giá trị lọc kèm số sản phẩm có giá trị đó
public class FilterValueDTO {
    private String value;
    private long count;

    public FilterValueDTO(String value, long count) {
        this.value = value;
        this.count = count;
    }

    public String getValue() {
        return value;
    }

    public void setValue(String value) {
        this.value = value;
    }

    public long getCount() {
        return count;
    }

    public void setCount(long count) {
        this.count = count;
    }
}
