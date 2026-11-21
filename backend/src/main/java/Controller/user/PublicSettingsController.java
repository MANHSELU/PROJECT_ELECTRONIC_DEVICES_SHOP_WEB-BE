package Controller.user;

import DTO.PublicSettingsDTO;
import Interface.SettingsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/settings")
public class PublicSettingsController {
    @Autowired
    private SettingsService settingsService;

    @GetMapping("/public")
    public ResponseEntity<PublicSettingsDTO> getPublicSettings() {
        return ResponseEntity.ok(settingsService.getPublicSettings());
    }
}
