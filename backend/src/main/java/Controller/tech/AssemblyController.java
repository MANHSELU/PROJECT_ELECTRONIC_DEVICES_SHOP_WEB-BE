package Controller.tech;

import DTO.AssemblyFinishDTO;
import DTO.AssemblyIssueDTO;
import DTO.AssemblyJobDTO;
import Interface.AssemblyService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/tech/jobs")
public class AssemblyController {
    @Autowired
    private AssemblyService assemblyService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','SALE','TECHNICIAN')")
    public ResponseEntity<List<AssemblyJobDTO>> getJobs() {
        return ResponseEntity.ok(assemblyService.listJobs());
    }

    @PostMapping("/{orderId}/claim")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIAN')")
    public ResponseEntity<AssemblyJobDTO> claim(Authentication authentication, @PathVariable int orderId) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(assemblyService.claim(orderId, email));
    }

    @PostMapping("/{orderId}/start")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIAN')")
    public ResponseEntity<AssemblyJobDTO> start(Authentication authentication, @PathVariable int orderId) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(assemblyService.start(orderId, email));
    }

    @PostMapping("/{orderId}/finish")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIAN')")
    public ResponseEntity<AssemblyJobDTO> finish(Authentication authentication, @PathVariable int orderId,
                                                 @RequestBody(required = false) AssemblyFinishDTO request) {
        String email = (String) authentication.getPrincipal();
        String note = null;
        if (request != null) {
            note = request.getNote();
        }
        return ResponseEntity.ok(assemblyService.finish(orderId, note, email));
    }

    @PostMapping("/{orderId}/report-issue")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIAN')")
    public ResponseEntity<AssemblyJobDTO> reportIssue(Authentication authentication, @PathVariable int orderId,
                                                      @RequestBody(required = false) AssemblyIssueDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(assemblyService.reportIssue(orderId, request, email));
    }
}
