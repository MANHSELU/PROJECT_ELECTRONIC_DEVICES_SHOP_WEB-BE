package Util;

import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class VnpayUtilTest {

    @Test
    void queryIsSortedByKey() {
        Map<String, String> params = new HashMap<>();
        params.put("vnp_b", "2");
        params.put("vnp_a", "1");
        assertEquals("vnp_a=1&vnp_b=2", VnpayUtil.buildQuery(params));
    }

    @Test
    void valuesAreUrlEncoded() {
        Map<String, String> params = new HashMap<>();
        params.put("vnp_OrderInfo", "Thanh toan don DH01&x");
        assertEquals("vnp_OrderInfo=Thanh+toan+don+DH01%26x", VnpayUtil.buildQuery(params));
    }

    @Test
    void signedQueryVerifies() {
        String secret = "test-secret";
        Map<String, String> params = new HashMap<>();
        params.put("vnp_TxnRef", "DH20261121-0001");
        params.put("vnp_Amount", "1500000");
        String url = VnpayUtil.buildPaymentUrl("http://pay", params, secret);

        Map<String, String> back = new HashMap<>(params);
        back.put("vnp_SecureHash", url.substring(url.indexOf("vnp_SecureHash=") + 15));
        assertTrue(VnpayUtil.verify(back, secret));
        assertFalse(VnpayUtil.verify(back, "wrong-secret"));

        back.put("vnp_Amount", "1");
        assertFalse(VnpayUtil.verify(back, secret));
    }

    @Test
    void missingHashFails() {
        Map<String, String> params = new HashMap<>();
        params.put("vnp_Amount", "1");
        assertFalse(VnpayUtil.verify(params, "secret"));
    }
}
