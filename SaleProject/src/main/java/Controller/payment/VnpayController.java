package Controller.payment;

import DTO.VnpayIpnResponseDTO;
import Interface.VnpayService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

// Hai API public cho VNPay, bảo vệ bằng chữ ký
@RestController
@RequestMapping("/api/payments/vnpay")
public class VnpayController {
    @Autowired
    private VnpayService vnpayService;

    // Trình duyệt quay về: chỉ chuyển hướng để hiển thị, không đổi đơn
    @GetMapping("/return")
    public ResponseEntity<Void> vnpayReturn(@RequestParam Map<String, String> params) {
        String url = vnpayService.buildReturnRedirect(params);
        return ResponseEntity.status(302).header(HttpHeaders.LOCATION, url).build();
    }

    // VNPay gọi server-to-server, luôn trả HTTP 200
    @GetMapping("/ipn")
    public ResponseEntity<VnpayIpnResponseDTO> vnpayIpn(@RequestParam Map<String, String> params) {
        return ResponseEntity.ok(vnpayService.handleIpn(params));
    }
}
