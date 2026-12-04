package Services.cash;

import Util.InputRules;
import DTO.CashShiftDTO;
import DTO.CashShiftPageDTO;
import DTO.CloseShiftDTO;
import DTO.OpenShiftDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.CashShiftService;
import Mapper.CashReceiptMapper;
import Model.CashShift;
import Model.PaymentReceipt;
import Model.Users;
import Repository.cash.CashShiftRepository;
import Repository.cash.PaymentReceiptRepository;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class CashShiftServiceImpl implements CashShiftService {
    @Autowired
    private CashShiftRepository shiftRepository;
    @Autowired
    private PaymentReceiptRepository receiptRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private CashReceiptMapper cashReceiptMapper;

    @Override
    @Transactional
    public CashShiftDTO getCurrentShift(String email) {
        Users staff = findActor(email);
        CashShift shift = findOpenShift(staff);
        if (shift == null) {
            return null;
        }
        List<PaymentReceipt> receipts = receiptRepository.findByShiftId(shift.getId());
        applyTotals(shift, receipts);
        return cashReceiptMapper.toShiftDTO(shift, receipts);
    }

    @Override
    @Transactional
    public CashShiftDTO openShift(String email, OpenShiftDTO request) {
        BigDecimal openingCash = BigDecimal.ZERO;
        if (request != null && request.getOpeningCash() != null) {
            openingCash = request.getOpeningCash();
        }
        if (openingCash.compareTo(BigDecimal.ZERO) < 0) {
            throw new AppException(ErrorCode.CASH_SHIFT_AMOUNT_INVALID);
        }
        InputRules.requireMoney(openingCash, "Tiền đầu ca");
        Users staff = findActor(email);
        if (findOpenShift(staff) != null) {
            throw new AppException(ErrorCode.CASH_SHIFT_ALREADY_OPEN);
        }
        CashShift shift = new CashShift();
        shift.setStaff(staff);
        shift.setOpenedAt(LocalDateTime.now());
        shift.setOpeningCash(openingCash);
        shift.setStatus(CashShift.Status.OPEN);
        applyTotals(shift, new ArrayList<>());
        shiftRepository.save(shift);
        return cashReceiptMapper.toShiftDTO(shift, new ArrayList<>());
    }

    @Override
    @Transactional
    public CashShiftDTO closeCurrentShift(String email, CloseShiftDTO request) {
        if (request == null || request.getCountedCash() == null) {
            throw new AppException(ErrorCode.CASH_SHIFT_COUNTED_REQUIRED);
        }
        BigDecimal countedCash = request.getCountedCash();
        if (countedCash.compareTo(BigDecimal.ZERO) < 0) {
            throw new AppException(ErrorCode.CASH_SHIFT_AMOUNT_INVALID);
        }
        InputRules.requireBigMoney(countedCash, "Tiền mặt đếm được");
        InputRules.optionalText(request.getNote(), "Ghi chú", InputRules.MAX_NOTE);
        Users staff = findActor(email);
        CashShift shift = findOpenShift(staff);
        if (shift == null) {
            throw new AppException(ErrorCode.CASH_SHIFT_NOT_OPEN);
        }
        List<PaymentReceipt> receipts = receiptRepository.findByShiftId(shift.getId());
        applyTotals(shift, receipts);

        BigDecimal difference = countedCash.subtract(shift.getExpectedCash());
        String note = trimOrNull(request.getNote());
        if (difference.compareTo(BigDecimal.ZERO) != 0 && note == null) {
            throw new AppException(ErrorCode.CASH_SHIFT_NOTE_REQUIRED);
        }
        shift.setCountedCash(countedCash);
        shift.setDifference(difference);
        shift.setNote(note);
        shift.setClosedAt(LocalDateTime.now());
        shift.setStatus(CashShift.Status.CLOSED);
        shiftRepository.save(shift);
        return cashReceiptMapper.toShiftDTO(shift, receipts);
    }

    @Override
    @Transactional
    public CashShiftPageDTO searchShifts(String email, boolean isAdmin, Integer staffId, LocalDate fromDate,
                                         LocalDate toDate, int page, int size) {
        int staffFilter = 0;
        if (staffId != null) {
            staffFilter = staffId;
        }
        if (!isAdmin) {
            Users actor = findActor(email);
            staffFilter = actor.getUser_id();
        }
        LocalDateTime fromTime = null;
        if (fromDate != null) {
            fromTime = fromDate.atStartOfDay();
        }
        LocalDateTime toTime = null;
        if (toDate != null) {
            toTime = toDate.plusDays(1).atStartOfDay();
        }
        Page<CashShift> shiftPage = shiftRepository.search(staffFilter, fromTime, toTime,
                PageRequest.of(fixPage(page), fixSize(size)));
        List<CashShiftDTO> items = new ArrayList<>();
        for (CashShift shift : shiftPage.getContent()) {
            if (shift.getStatus() == CashShift.Status.OPEN) {
                applyTotals(shift, receiptRepository.findByShiftId(shift.getId()));
            }
            items.add(cashReceiptMapper.toShiftDTO(shift, null));
        }
        return cashReceiptMapper.toShiftPageDTO(shiftPage, items);
    }

    @Override
    @Transactional
    public CashShiftDTO getShift(int id, String email, boolean isAdmin) {
        CashShift shift = shiftRepository.findById(id).orElse(null);
        if (shift == null) {
            throw new AppException(ErrorCode.CASH_SHIFT_NOT_FOUND);
        }
        if (!isAdmin) {
            Users actor = findActor(email);
            if (shift.getStaff() == null || shift.getStaff().getUser_id() != actor.getUser_id()) {
                throw new AppException(ErrorCode.CASH_SHIFT_FORBIDDEN);
            }
        }
        List<PaymentReceipt> receipts = receiptRepository.findByShiftId(shift.getId());
        if (shift.getStatus() == CashShift.Status.OPEN) {
            applyTotals(shift, receipts);
        }
        return cashReceiptMapper.toShiftDTO(shift, receipts);
    }

    private void applyTotals(CashShift shift, List<PaymentReceipt> receipts) {
        BigDecimal cashIn = BigDecimal.ZERO;
        BigDecimal cashOut = BigDecimal.ZERO;
        BigDecimal bankIn = BigDecimal.ZERO;
        BigDecimal refundTotal = BigDecimal.ZERO;
        int count = 0;
        for (PaymentReceipt receipt : receipts) {
            if (receipt.isCancelledReceipt()) {
                continue;
            }
            count++;
            boolean isCash = receipt.getMethod() == PaymentReceipt.Method.CASH;
            if (receipt.getType() == PaymentReceipt.Type.REFUND) {
                refundTotal = refundTotal.add(receipt.getAmount());
                if (isCash) {
                    cashOut = cashOut.add(receipt.getAmount());
                }
            } else if (isCash) {
                cashIn = cashIn.add(receipt.getAmount());
            } else {
                bankIn = bankIn.add(receipt.getAmount());
            }
        }
        BigDecimal openingCash = shift.getOpeningCash();
        if (openingCash == null) {
            openingCash = BigDecimal.ZERO;
        }
        shift.setCashTotal(cashIn);
        shift.setBankTotal(bankIn);
        shift.setRefundTotal(refundTotal);
        shift.setReceiptCount(count);
        shift.setExpectedCash(openingCash.add(cashIn).subtract(cashOut));
    }

    private CashShift findOpenShift(Users staff) {
        List<CashShift> shifts = shiftRepository.findByStaffAndStatus(staff.getUser_id(), CashShift.Status.OPEN);
        if (shifts.isEmpty()) {
            return null;
        }
        return shifts.get(0);
    }

    private Users findActor(String email) {
        Users actor = userRepository.findByEmail(email);
        if (actor == null) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        return actor;
    }

    private String trimOrNull(String text) {
        if (text == null) {
            return null;
        }
        String trimmed = text.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        return trimmed;
    }

    private int fixPage(int page) {
        if (page < 0) {
            return 0;
        }
        return page;
    }

    private int fixSize(int size) {
        if (size < 1) {
            return 20;
        }
        if (size > 100) {
            return 100;
        }
        return size;
    }
}
