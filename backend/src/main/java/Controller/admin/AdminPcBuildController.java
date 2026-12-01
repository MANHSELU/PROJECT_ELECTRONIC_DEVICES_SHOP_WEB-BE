package Controller.admin;

import DTO.PcBuildDTO;
import DTO.PcBuildRequestDTO;
import Interface.PcBuildService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/pc-builds")
@PreAuthorize("hasAnyRole('ADMIN','SALE')")
public class AdminPcBuildController {
    @Autowired
    private PcBuildService pcBuildService;

    @GetMapping
    public ResponseEntity<List<PcBuildDTO>> listBuilds(Authentication authentication) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(pcBuildService.listBuilds(email));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PcBuildDTO> getBuild(Authentication authentication, @PathVariable int id) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(pcBuildService.getBuild(email, id));
    }

    @PostMapping
    public ResponseEntity<PcBuildDTO> createBuild(Authentication authentication, @RequestBody PcBuildRequestDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.status(201).body(pcBuildService.createBuild(email, request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PcBuildDTO> updateBuild(Authentication authentication, @PathVariable int id,
                                                  @RequestBody PcBuildRequestDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(pcBuildService.updateBuild(email, id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteBuild(Authentication authentication, @PathVariable int id) {
        String email = (String) authentication.getPrincipal();
        pcBuildService.deleteBuild(email, id);
        return ResponseEntity.ok(Map.of("message", "Đã xóa cấu hình"));
    }
}
