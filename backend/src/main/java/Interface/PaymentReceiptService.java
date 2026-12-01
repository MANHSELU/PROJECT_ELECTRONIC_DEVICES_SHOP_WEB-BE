package Interface;

import DTO.CancelReceiptDTO;
import DTO.PaymentReceiptDTO;
import DTO.PaymentReceiptPageDTO;
import DTO.ReceiptRequestDTO;
import Model.CashShift;
import Model.Order;
import Model.PaymentReceipt;
import Model.Users;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface PaymentReceiptService {
    List<PaymentReceiptDTO> getOrderReceipts(int orderId);

    PaymentReceiptDTO getReceipt(int id);

    PaymentReceiptDTO createReceipt(int orderId, ReceiptRequestDTO request, String actorEmail);

    PaymentReceiptPageDTO searchReceipts(LocalDate fromDate, LocalDate toDate, PaymentReceipt.Method method,
                                         PaymentReceipt.Type type, Integer staffId, String keyword,
                                         int page, int size);

    PaymentReceiptDTO cancelReceipt(int id, CancelReceiptDTO request, String actorEmail);

    CashShift requireShiftForMethod(Users actor, PaymentReceipt.Method method);

    void addDeposit(Order order, BigDecimal amount, PaymentReceipt.Method method, CashShift shift, Users actor);

    void collectRemaining(Order order, PaymentReceipt.Method method, String note, String actorEmail);

    boolean hasReceipts(int orderId);
}
