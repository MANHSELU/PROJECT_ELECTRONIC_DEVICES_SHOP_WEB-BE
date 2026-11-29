package Interface;

import DTO.AssemblyIssueDTO;
import DTO.AssemblyJobDTO;

import java.util.List;

public interface AssemblyService {
    List<AssemblyJobDTO> listJobs();

    AssemblyJobDTO claim(int orderId, String actorEmail);

    AssemblyJobDTO start(int orderId, String actorEmail);

    AssemblyJobDTO finish(int orderId, String note, String actorEmail);

    AssemblyJobDTO reportIssue(int orderId, AssemblyIssueDTO request, String actorEmail);
}
