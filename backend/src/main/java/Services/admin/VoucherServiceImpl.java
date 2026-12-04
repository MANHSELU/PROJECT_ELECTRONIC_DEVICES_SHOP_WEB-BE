package Services.admin;

import Util.InputRules;
import DTO.ActiveVoucherDTO;
import DTO.VoucherDTO;
import DTO.VoucherPageDTO;
import DTO.VoucherRequestDTO;
import DTO.VoucherValidateResultDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.VoucherService;
import Mapper.VoucherMapper;
import Model.Voucher;
import Repository.product.VoucherRepository;
import Util.VoucherCalculator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class VoucherServiceImpl implements VoucherService {
    @Autowired
    private VoucherRepository voucherRepository;
    @Autowired
    private VoucherMapper voucherMapper;

    @Override
    @Transactional(readOnly = true)
    public List<ActiveVoucherDTO> getActiveVouchers() {
        LocalDateTime now = LocalDateTime.now();
        List<Voucher> vouchers = voucherRepository.findActiveVouchers(now, PageRequest.of(0, 6));
        List<ActiveVoucherDTO> result = new ArrayList<>();
        for (Voucher voucher : vouchers) {
            result.add(voucherMapper.toActiveDTO(voucher));
        }
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public VoucherPageDTO getVouchers(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new AppException(ErrorCode.VOUCHER_INVALID, "page phải >= 0 và size từ 1 đến 100");
        }
        Page<Voucher> voucherPage = voucherRepository.findAllNewestFirst(PageRequest.of(page, size));
        return voucherMapper.toPageDTO(voucherPage);
    }

    @Override
    @Transactional
    public VoucherDTO createVoucher(VoucherRequestDTO request) {
        if (request == null || request.getCode() == null) {
            throw new AppException(ErrorCode.VOUCHER_INVALID);
        }
        Voucher voucher = new Voucher();
        String code = request.getCode().trim().toUpperCase();
        checkCodeFree(code);
        voucher.setCode(code);
        applyFields(voucher, request);
        checkVoucher(voucher);
        voucherRepository.save(voucher);
        return voucherMapper.toDTO(voucher);
    }

    @Override
    @Transactional
    public VoucherDTO updateVoucher(int id, VoucherRequestDTO request) {
        Voucher voucher = findVoucher(id);
        if (request == null) {
            throw new AppException(ErrorCode.VOUCHER_INVALID);
        }
        // Đổi mã thì phải kiểm tra trùng
        if (request.getCode() != null) {
            String code = request.getCode().trim().toUpperCase();
            if (!code.equals(voucher.getCode())) {
                checkCodeFree(code);
            }
            voucher.setCode(code);
        }
        applyFields(voucher, request);
        checkVoucher(voucher);
        voucherRepository.save(voucher);
        return voucherMapper.toDTO(voucher);
    }

    @Override
    @Transactional
    public void deleteVoucher(int id) {
        Voucher voucher = findVoucher(id);
        voucher.setActive(false);
        voucherRepository.save(voucher);
    }

    @Override
    @Transactional(readOnly = true)
    public VoucherValidateResultDTO validate(String code, BigDecimal subtotal) {
        VoucherValidateResultDTO result = new VoucherValidateResultDTO();
        result.setValid(false);
        result.setDiscountAmount(BigDecimal.ZERO);
        if (code == null || code.trim().isEmpty()) {
            result.setMessage("Vui lòng nhập mã giảm giá");
            return result;
        }
        if (subtotal == null || subtotal.signum() < 0) {
            result.setMessage("Tổng tiền hàng không hợp lệ");
            return result;
        }
        Voucher voucher = voucherRepository.findByCode(code.trim().toUpperCase());
        String error = VoucherCalculator.checkError(voucher, subtotal, LocalDateTime.now());
        if (error != null) {
            result.setMessage(error);
            return result;
        }
        result.setValid(true);
        result.setDiscountAmount(VoucherCalculator.calculateDiscount(voucher, subtotal));
        result.setMessage("Áp dụng mã giảm giá thành công");
        return result;
    }

    @Override
    @Transactional
    public BigDecimal applyVoucher(String code, BigDecimal subtotal) {
        Voucher voucher = voucherRepository.findByCode(code.trim().toUpperCase());
        // Kiểm tra lại điều kiện ngay lúc đặt hàng
        String error = VoucherCalculator.checkError(voucher, subtotal, LocalDateTime.now());
        if (error != null) {
            throw new AppException(ErrorCode.VOUCHER_NOT_APPLICABLE, error);
        }
        // Tăng lượt dùng có điều kiện, 0 dòng nghĩa là vừa có đơn khác dùng hết lượt
        int updatedRows = voucherRepository.increaseUsedCount(voucher.getId());
        if (updatedRows == 0) {
            throw new AppException(ErrorCode.VOUCHER_NOT_APPLICABLE, "Mã giảm giá đã hết lượt sử dụng");
        }
        return VoucherCalculator.calculateDiscount(voucher, subtotal);
    }

    private Voucher findVoucher(int id) {
        Voucher voucher = voucherRepository.findById(id).orElse(null);
        if (voucher == null) {
            throw new AppException(ErrorCode.VOUCHER_NOT_FOUND);
        }
        return voucher;
    }

    private void checkCodeFree(String code) {
        if (!code.matches("[A-Z0-9_-]{3,30}")) {
            throw new AppException(ErrorCode.VOUCHER_INVALID, "Mã phải từ 3 đến 30 ký tự gồm chữ, số, gạch ngang hoặc gạch dưới");
        }
        if (voucherRepository.existsByCode(code)) {
            throw new AppException(ErrorCode.VOUCHER_CODE_EXISTS);
        }
    }

    // Chép các trường người dùng gửi lên (trường null thì giữ nguyên)
    private void applyFields(Voucher voucher, VoucherRequestDTO request) {
        if (request.getType() != null) {
            voucher.setType(request.getType());
        }
        if (request.getValue() != null) {
            voucher.setValue(request.getValue());
        }
        if (request.getMinOrderAmount() != null) {
            voucher.setMinOrderAmount(request.getMinOrderAmount());
        }
        if (request.getMaxDiscount() != null) {
            voucher.setMaxDiscount(request.getMaxDiscount());
        }
        if (request.getStartAt() != null) {
            voucher.setStartAt(request.getStartAt());
        }
        if (request.getEndAt() != null) {
            voucher.setEndAt(request.getEndAt());
        }
        if (request.getUsageLimit() != null) {
            voucher.setUsageLimit(request.getUsageLimit());
        }
        if (request.getIsActive() != null) {
            voucher.setActive(request.getIsActive());
        }
    }

    // Kiểm tra voucher sau khi đã chép dữ liệu
    private void checkVoucher(Voucher voucher) {
        if (voucher.getType() == null || voucher.getValue() == null || voucher.getValue().signum() <= 0) {
            throw new AppException(ErrorCode.VOUCHER_INVALID, "Loại mã và giá trị giảm (lớn hơn 0) là bắt buộc");
        }
        if (voucher.getType() == Voucher.Type.PERCENT && voucher.getValue().compareTo(BigDecimal.valueOf(100)) > 0) {
            throw new AppException(ErrorCode.VOUCHER_INVALID, "Giảm theo phần trăm không được vượt quá 100");
        }
        if (voucher.getMinOrderAmount() == null || voucher.getMinOrderAmount().signum() < 0) {
            throw new AppException(ErrorCode.VOUCHER_INVALID, "Đơn tối thiểu phải >= 0");
        }
        if (voucher.getMaxDiscount() != null && voucher.getMaxDiscount().signum() <= 0) {
            throw new AppException(ErrorCode.VOUCHER_INVALID, "Giảm tối đa phải lớn hơn 0");
        }
        if (voucher.getUsageLimit() != null && voucher.getUsageLimit() < 1) {
            throw new AppException(ErrorCode.VOUCHER_INVALID, "Giới hạn lượt dùng phải >= 1");
        }
        if (voucher.getType() == Voucher.Type.FIXED) {
            InputRules.requireMoney(voucher.getValue(), "Số tiền giảm");
        }
        InputRules.requireMoney(voucher.getMinOrderAmount(), "Đơn tối thiểu");
        if (voucher.getMaxDiscount() != null) {
            InputRules.requireMoney(voucher.getMaxDiscount(), "Giảm tối đa");
        }
        if (voucher.getUsageLimit() != null && voucher.getUsageLimit() > InputRules.MAX_USAGE_LIMIT) {
            throw new AppException(ErrorCode.VOUCHER_INVALID, "Giới hạn lượt dùng tối đa " + InputRules.MAX_USAGE_LIMIT);
        }
        if (voucher.getStartAt() != null && voucher.getEndAt() != null
                && !voucher.getEndAt().isAfter(voucher.getStartAt())) {
            throw new AppException(ErrorCode.VOUCHER_INVALID, "Thời gian kết thúc phải sau thời gian bắt đầu");
        }
    }
}
