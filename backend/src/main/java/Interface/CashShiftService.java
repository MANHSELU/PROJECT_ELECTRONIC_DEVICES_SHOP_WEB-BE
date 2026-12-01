package Interface;

import DTO.CashShiftDTO;
import DTO.CashShiftPageDTO;
import DTO.CloseShiftDTO;
import DTO.OpenShiftDTO;

import java.time.LocalDate;

public interface CashShiftService {
    CashShiftDTO getCurrentShift(String email);

    CashShiftDTO openShift(String email, OpenShiftDTO request);

    CashShiftDTO closeCurrentShift(String email, CloseShiftDTO request);

    CashShiftPageDTO searchShifts(String email, boolean isAdmin, Integer staffId, LocalDate fromDate,
                                  LocalDate toDate, int page, int size);

    CashShiftDTO getShift(int id, String email, boolean isAdmin);
}
