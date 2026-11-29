package Mapper;

import DTO.AssemblyJobDTO;
import DTO.AssemblyJobLineDTO;
import Model.Order;
import Model.OrderDetail;
import Model.Users;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class AssemblyMapper {

    public AssemblyJobDTO toJobDTO(Order order) {
        AssemblyJobDTO dto = new AssemblyJobDTO();
        dto.setOrderId(order.getOrder_id());
        dto.setOrderCode(order.getOrderCode());
        dto.setStatus(order.getStatus());
        dto.setCustomerName(customerNameOf(order));
        Users technician = order.getAssignedTechnician();
        if (technician != null) {
            dto.setAssignedTechnicianId(technician.getUser_id());
            dto.setAssignedTechnicianName(technician.getUser_name());
        }
        dto.setAssemblyNote(order.getAssemblyNote());
        dto.setAssemblyStartedAt(order.getAssemblyStartedAt());
        dto.setAssemblyFinishedAt(order.getAssemblyFinishedAt());
        dto.setCreatedAt(order.getCreatedAt());

        List<AssemblyJobLineDTO> lines = new ArrayList<>();
        if (order.getOrderDetails() != null) {
            for (OrderDetail detail : order.getOrderDetails()) {
                lines.add(toLineDTO(detail));
            }
        }
        dto.setLines(lines);
        return dto;
    }

    public List<AssemblyJobDTO> toJobDTOList(List<Order> orders) {
        List<AssemblyJobDTO> result = new ArrayList<>();
        for (Order order : orders) {
            result.add(toJobDTO(order));
        }
        return result;
    }

    private AssemblyJobLineDTO toLineDTO(OrderDetail detail) {
        AssemblyJobLineDTO dto = new AssemblyJobLineDTO();
        dto.setOrderDetailId(detail.getOrderDetail_id());
        String name = detail.getName();
        if (name == null && detail.getProduct() != null) {
            name = detail.getProduct().getProduct_name();
        }
        dto.setName(name);
        dto.setSpec(detail.getSpec());
        dto.setQuantity(detail.getQuantity());
        dto.setLineType(detail.getLineType());
        dto.setFulfillment(detail.getFulfillment());
        return dto;
    }

    private String customerNameOf(Order order) {
        if (order.getCustomerName() != null) {
            return order.getCustomerName();
        }
        if (order.getReceiverName() != null) {
            return order.getReceiverName();
        }
        if (order.getUsers() != null) {
            return order.getUsers().getUser_name();
        }
        return null;
    }
}
