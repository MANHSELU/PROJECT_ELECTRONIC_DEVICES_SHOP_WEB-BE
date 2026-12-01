package Interface;

import DTO.PcBuildDTO;
import DTO.PcBuildRequestDTO;

import java.util.List;

public interface PcBuildService {
    List<PcBuildDTO> listBuilds(String email);

    PcBuildDTO getBuild(String email, int id);

    PcBuildDTO createBuild(String email, PcBuildRequestDTO request);

    PcBuildDTO updateBuild(String email, int id, PcBuildRequestDTO request);

    void deleteBuild(String email, int id);
}
