package Model;

import jakarta.persistence.*;

// Cài đặt cửa hàng dạng key/value (ví dụ: shippingFee = 30000)
@Entity
@Table(name = "settings")
public class Setting {
    @Id
    @Column(name = "setting_key", length = 50)
    private String key;
    @Column(name = "setting_value", length = 255)
    private String value;

    public Setting() {
    }

    public Setting(String key, String value) {
        this.key = key;
        this.value = value;
    }

    public String getKey() {
        return key;
    }

    public void setKey(String key) {
        this.key = key;
    }

    public String getValue() {
        return value;
    }

    public void setValue(String value) {
        this.value = value;
    }
}
