package Controller.admin;

import DTO.SettingsDTO;
import Interface.SettingsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/settings")
@PreAuthorize("hasRole('ADMIN')")
public class AdminSettingsController {
    @Autowired
    private SettingsService settingsService;

    @GetMapping
    public ResponseEntity<SettingsDTO> getSettings() {
        return ResponseEntity.ok(settingsService.getAdminSettings());
    }

    @PatchMapping
    public ResponseEntity<SettingsDTO> updateSettings(@RequestBody SettingsDTO request) {
        return ResponseEntity.ok(settingsService.updateSettings(request));
    }
}
