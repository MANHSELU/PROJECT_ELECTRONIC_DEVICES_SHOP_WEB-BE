package Interface;

import DTO.VnpayIpnResponseDTO;
import DTO.VnpayUrlDTO;

import java.util.Map;

public interface VnpayService {
    VnpayUrlDTO createPaymentUrl(String email, int orderId, String clientIp);

    // VNPay gọi server-to-server, cập nhật đơn hàng
    VnpayIpnResponseDTO handleIpn(Map<String, String> params);

    // Trình duyệt quay về, chỉ trả địa chỉ frontend để hiển thị, không đổi đơn
    String buildReturnRedirect(Map<String, String> params);
}
