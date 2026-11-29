package Interface;

import DTO.ProcurementDTO;
import DTO.ProcurementPageDTO;
import DTO.ProcurementUpdateDTO;

public interface ProcurementService {
    ProcurementPageDTO listProcurements(String status, Integer supplierId, Integer orderId, int page, int size);

    ProcurementDTO updateProcurement(int id, ProcurementUpdateDTO request, String actorEmail);

    ProcurementDTO arrive(int id, String actorEmail);
}
