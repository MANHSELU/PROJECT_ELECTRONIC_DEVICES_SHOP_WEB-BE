package Services.warranty;

import Model.PaymentReceipt;
import Interface.PaymentReceiptService;
import DTO.ReceiptRequestDTO;
import DTO.WarrantyStatusRequestDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.StockLedgerService;
import Model.StockMovement;
import Model.Supplier;
import Model.WarrantyTicket;
import Repository.product.SupplierRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Component
public class WarrantyStatusHandler {
    private static final String STOCK_REF_TYPE = "WARRANTY";

    @Autowired
    private SupplierRepository supplierRepository;
    @Autowired
    private StockLedgerService stockLedgerService;
    @Autowired
    private PaymentReceiptService paymentReceiptService;

    public void applyTarget(WarrantyTicket ticket, WarrantyTicket.Status target, WarrantyStatusRequestDTO request,
                            String note, String actorEmail, LocalDateTime now) {
        if (target == WarrantyTicket.Status.SENT_TO_VENDOR) {
            applySentToVendor(ticket, request);
        } else if (target == WarrantyTicket.Status.DONE) {
            applyDone(ticket, request, note, actorEmail);
        } else if (target == WarrantyTicket.Status.REJECTED) {
            applyRejected(ticket, note);
        } else if (target == WarrantyTicket.Status.RETURNED) {
            ticket.setReturnedAt(now);
        }
    }

    private void applySentToVendor(WarrantyTicket ticket, WarrantyStatusRequestDTO request) {
        if (request.getSupplierId() == null) {
            throw new AppException(ErrorCode.WARRANTY_SUPPLIER_REQUIRED);
        }
        Supplier supplier = supplierRepository.findById(request.getSupplierId()).orElse(null);
        if (supplier == null) {
            throw new AppException(ErrorCode.SUPPLIER_NOT_FOUND);
        }
        ticket.setSupplier(supplier);
        ticket.setExpectedReturnDate(request.getExpectedReturnDate());
    }

    private void applyDone(WarrantyTicket ticket, WarrantyStatusRequestDTO request, String note, String actorEmail) {
        WarrantyTicket.Resolution resolution = parseResolution(request.getResolution());
        if (resolution == null) {
            throw new AppException(ErrorCode.WARRANTY_RESOLUTION_INVALID);
        }
        if (resolution == WarrantyTicket.Resolution.REFUNDED) {
            BigDecimal amount = request.getRefundAmount();
            if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
                throw new AppException(ErrorCode.WARRANTY_RESOLUTION_INVALID);
            }
            createRefundReceipt(ticket, request, amount, actorEmail);
            ticket.setRefundAmount(amount);
        }
        if (resolution == WarrantyTicket.Resolution.REPLACED_FROM_STOCK) {
            takeReplacementFromStock(ticket, actorEmail);
        }
        ticket.setResolution(resolution);
        ticket.setResolutionNote(note);
    }

    private void createRefundReceipt(WarrantyTicket ticket, WarrantyStatusRequestDTO request, BigDecimal amount,
                                     String actorEmail) {
        if (ticket.getOrder() == null) {
            throw new AppException(ErrorCode.WARRANTY_REFUND_NEEDS_ORDER);
        }
        if (request.getRefundMethod() == null) {
            throw new AppException(ErrorCode.WARRANTY_REFUND_METHOD_REQUIRED);
        }
        ReceiptRequestDTO receipt = new ReceiptRequestDTO();
        receipt.setType(PaymentReceipt.Type.REFUND);
        receipt.setMethod(request.getRefundMethod());
        receipt.setAmount(amount);
        receipt.setNote("Hoàn tiền bảo hành phiếu " + ticket.getCode());
        paymentReceiptService.createReceipt(ticket.getOrder().getOrder_id(), receipt, actorEmail);
    }

    private void takeReplacementFromStock(WarrantyTicket ticket, String actorEmail) {
        if (ticket.getProduct() == null) {
            throw new AppException(ErrorCode.WARRANTY_RESOLUTION_INVALID);
        }
        String reason = "Đổi hàng bảo hành phiếu " + ticket.getCode();
        boolean taken = stockLedgerService.decrease(ticket.getProduct(), 1, StockMovement.Type.WARRANTY_REPLACE,
                STOCK_REF_TYPE, ticket.getId(), actorEmail, reason);
        if (!taken) {
            throw new AppException(ErrorCode.WARRANTY_STOCK_NOT_ENOUGH);
        }
    }

    private void applyRejected(WarrantyTicket ticket, String note) {
        if (note == null) {
            throw new AppException(ErrorCode.WARRANTY_NOTE_REQUIRED);
        }
        ticket.setRejectReason(note);
    }

    private WarrantyTicket.Resolution parseResolution(String resolution) {
        if (resolution == null) {
            return null;
        }
        for (WarrantyTicket.Resolution value : WarrantyTicket.Resolution.values()) {
            if (value.name().equalsIgnoreCase(resolution.trim())) {
                return value;
            }
        }
        return null;
    }
}
