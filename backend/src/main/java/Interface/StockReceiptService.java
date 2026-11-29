package Interface;

import DTO.ReceiptLineInput;
import DTO.StockReceiptDTO;
import DTO.StockReceiptPageDTO;
import DTO.StockReceiptRequestDTO;
import Model.Order;
import Model.StockReceipt;

import java.time.LocalDate;
import java.util.List;

public interface StockReceiptService {
    StockReceiptPageDTO getReceipts(StockReceipt.Status status, Integer supplierId, LocalDate fromDate,
                                    LocalDate toDate, int page, int size);

    StockReceiptDTO getReceipt(int id);

    StockReceiptDTO createReceipt(StockReceiptRequestDTO request, String actorEmail);

    StockReceiptDTO updateReceipt(int id, StockReceiptRequestDTO request);

    StockReceiptDTO completeReceipt(int id, String actorEmail);

    StockReceiptDTO cancelReceipt(int id, String actorEmail, boolean isAdmin);

    StockReceipt createCompletedForOrderArrival(Order order, List<ReceiptLineInput> lines, String actorEmail);
}
