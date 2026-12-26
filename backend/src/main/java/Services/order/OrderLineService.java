package Services.order;

import Model.Order;
import Model.OrderDetail;
import Model.ProcurementItem;
import Repository.product.OrderDetailRepository;
import Repository.product.ProcurementItemRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Service
public class OrderLineService {
    @Autowired
    private OrderDetailRepository orderDetailRepository;
    @Autowired
    private ProcurementItemRepository procurementItemRepository;

    public OrderDetail copyLine(Order order, OrderDetail source, int quantity, BigDecimal price,
                                OrderDetail.Fulfillment fulfillment) {
        OrderDetail line = new OrderDetail();
        line.setOrder(order);
        line.setProduct(source.getProduct());
        line.setLineType(source.getLineType());
        line.setName(source.getName());
        line.setSpec(source.getSpec());
        line.setPrice(price);
        line.setWarrantyMonths(source.getWarrantyMonths());
        line.setQuantity(quantity);
        line.setFulfillment(fulfillment);
        orderDetailRepository.save(line);
        return line;
    }

    public ProcurementItem createProcurement(Order order, OrderDetail line, String note) {
        LocalDateTime now = LocalDateTime.now();
        ProcurementItem item = new ProcurementItem();
        item.setOrder(order);
        item.setOrderDetail(line);
        item.setProduct(line.getProduct());
        item.setName(line.getName());
        item.setQuantity(line.getQuantity());
        item.setStatus(ProcurementItem.Status.NEED_ORDER);
        item.setNote(note);
        item.setCreatedAt(now);
        item.setUpdatedAt(now);
        procurementItemRepository.save(item);
        return item;
    }
}
