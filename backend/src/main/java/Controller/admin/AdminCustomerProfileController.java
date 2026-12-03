package Controller.admin;

import DTO.CustomerFollowUpDTO;
import DTO.CustomerNoteDTO;
import DTO.CustomerNoteRequestDTO;
import DTO.CustomerNoteUpdateDTO;
import DTO.CustomerProfileDetailDTO;
import DTO.CustomerProfilePageDTO;
import Interface.CustomerProfileService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('ADMIN','SALE')")
public class AdminCustomerProfileController {
    @Autowired
    private CustomerProfileService customerProfileService;

    @GetMapping("/customer-profiles")
    public ResponseEntity<CustomerProfilePageDTO> searchProfiles(@RequestParam(required = false) String keyword,
                                                                 @RequestParam(defaultValue = "recent") String sort,
                                                                 @RequestParam(defaultValue = "0") int page,
                                                                 @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(customerProfileService.searchProfiles(keyword, sort, page, size));
    }

    @GetMapping("/customer-profiles/{key}")
    public ResponseEntity<CustomerProfileDetailDTO> getProfile(@PathVariable String key) {
        return ResponseEntity.ok(customerProfileService.getProfile(key));
    }

    @PostMapping("/customer-profiles/{key}/notes")
    @PreAuthorize("hasRole('SALE')")
    public ResponseEntity<CustomerNoteDTO> addNote(Authentication authentication, @PathVariable String key,
                                                   @RequestBody CustomerNoteRequestDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(customerProfileService.addNote(email, key, request));
    }

    @PatchMapping("/customer-notes/{id}")
    @PreAuthorize("hasRole('SALE')")
    public ResponseEntity<CustomerNoteDTO> updateNote(Authentication authentication, @PathVariable int id,
                                                      @RequestBody CustomerNoteUpdateDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(customerProfileService.updateNote(email, id, request));
    }

    @GetMapping("/customer-follow-ups")
    public ResponseEntity<List<CustomerFollowUpDTO>> getFollowUps(Authentication authentication) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(customerProfileService.getFollowUps(email));
    }
}
