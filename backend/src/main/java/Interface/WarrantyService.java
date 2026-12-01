package Interface;

import DTO.CustomerWarrantyDTO;
import DTO.WarrantyLookupLineDTO;
import DTO.WarrantyPageDTO;
import DTO.WarrantyRequestDTO;
import DTO.WarrantyStatusRequestDTO;
import DTO.WarrantyTicketDTO;

import java.util.List;

public interface WarrantyService {
    List<WarrantyLookupLineDTO> lookup(String keyword);

    WarrantyPageDTO listTickets(String status, String keyword, int page, int size);

    WarrantyTicketDTO getTicket(int id);

    WarrantyTicketDTO createTicket(String actorEmail, WarrantyRequestDTO request);

    WarrantyTicketDTO changeStatus(int id, String actorEmail, WarrantyStatusRequestDTO request);

    List<CustomerWarrantyDTO> listTicketsOfMyOrder(String email, int orderId);
}
