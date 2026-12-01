package Util;

public class PhoneUtil {
    public static String normalize(String phone) {
        if (phone == null) {
            return "";
        }
        StringBuilder digits = new StringBuilder();
        for (int i = 0; i < phone.length(); i++) {
            char letter = phone.charAt(i);
            if (Character.isDigit(letter)) {
                digits.append(letter);
            }
        }
        String result = digits.toString();
        if (result.startsWith("84") && result.length() == 11) {
            result = "0" + result.substring(2);
        }
        return result;
    }
}
