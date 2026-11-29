package Interface;

import DTO.ActiveVoucherDTO;
import DTO.VoucherDTO;
import DTO.VoucherPageDTO;
import DTO.VoucherRequestDTO;
import DTO.VoucherValidateResultDTO;

import java.math.BigDecimal;
import java.util.List;

public interface VoucherService {
    VoucherPageDTO getVouchers(int page, int size);

    VoucherDTO createVoucher(VoucherRequestDTO request);

    VoucherDTO updateVoucher(int id, VoucherRequestDTO request);

    // Xóa mềm: đặt isActive = false
    void deleteVoucher(int id);

    // Kiểm tra mã cho khách xem trước, không ném lỗi khi mã sai
    VoucherValidateResultDTO validate(String code, BigDecimal subtotal);

    // Dùng khi đặt hàng: kiểm tra lại, tăng usedCount, trả về số tiền giảm (ném lỗi nếu mã không dùng được)
    BigDecimal applyVoucher(String code, BigDecimal subtotal);

    List<ActiveVoucherDTO> getActiveVouchers();
}
