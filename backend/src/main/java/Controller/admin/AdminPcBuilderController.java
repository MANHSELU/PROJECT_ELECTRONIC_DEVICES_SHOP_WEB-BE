package Controller.admin;

import DTO.PcBuildCheckRequestDTO;
import DTO.PcBuildCheckResultDTO;
import DTO.PcPartDTO;
import DTO.PcSlotDTO;
import Interface.PcBuilderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/pc-builder")
@PreAuthorize("hasAnyRole('ADMIN','SALE')")
public class AdminPcBuilderController {
    @Autowired
    private PcBuilderService pcBuilderService;

    @GetMapping("/slots")
    public ResponseEntity<List<PcSlotDTO>> getSlots() {
        return ResponseEntity.ok(pcBuilderService.getSlots());
    }

    @GetMapping("/parts")
    public ResponseEntity<List<PcPartDTO>> getParts(@RequestParam String slot,
                                                    @RequestParam(required = false) String keyword,
                                                    @RequestParam(required = false) String selected) {
        return ResponseEntity.ok(pcBuilderService.getParts(slot, keyword, selected));
    }

    @PostMapping("/check")
    public ResponseEntity<PcBuildCheckResultDTO> checkBuild(@RequestBody PcBuildCheckRequestDTO request) {
        return ResponseEntity.ok(pcBuilderService.checkBuild(request));
    }
}
