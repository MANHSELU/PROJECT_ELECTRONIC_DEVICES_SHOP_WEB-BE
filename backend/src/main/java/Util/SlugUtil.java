package Util;

import java.text.Normalizer;

public class SlugUtil {
    // Đổi tên tiếng Việt thành slug, ví dụ "Điện trở" -> "dien-tro"
    public static String toSlug(String text) {
        String result = text.trim().toLowerCase();
        result = result.replace("đ", "d");
        // Tách dấu ra khỏi chữ rồi xóa dấu
        result = Normalizer.normalize(result, Normalizer.Form.NFD);
        result = result.replaceAll("\\p{M}", "");
        // Ký tự không phải chữ/số thì thành dấu gạch ngang
        result = result.replaceAll("[^a-z0-9]+", "-");
        result = result.replaceAll("^-+|-+$", "");
        return result;
    }
}
