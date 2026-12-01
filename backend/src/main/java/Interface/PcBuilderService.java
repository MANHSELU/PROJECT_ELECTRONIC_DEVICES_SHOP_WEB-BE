package Interface;

import DTO.PcBuildCheckRequestDTO;
import DTO.PcBuildCheckResultDTO;
import DTO.PcPartDTO;
import DTO.PcSlotDTO;

import java.util.List;

public interface PcBuilderService {
    List<PcSlotDTO> getSlots();

    List<PcPartDTO> getParts(String slot, String keyword, String selected);

    PcBuildCheckResultDTO checkBuild(PcBuildCheckRequestDTO request);
}
