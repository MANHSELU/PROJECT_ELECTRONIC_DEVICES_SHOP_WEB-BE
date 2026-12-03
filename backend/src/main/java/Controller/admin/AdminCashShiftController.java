package Controller.admin;

import DTO.CashShiftDTO;
import DTO.CashShiftPageDTO;
import DTO.CloseShiftDTO;
import DTO.OpenShiftDTO;
import Interface.CashShiftService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/admin/shifts")
@PreAuthorize("hasAnyRole('ADMIN','SALE')")
public class AdminCashShiftController {
    @Autowired
    private CashShiftService cashShiftService;

    @GetMapping("/current")
    public ResponseEntity<CashShiftDTO> getCurrentShift(Authentication authentication) {
        String email = (String) authentication.getPrincipal();
        CashShiftDTO shift = cashShiftService.getCurrentShift(email);
        if (shift == null) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(shift);
    }

    @PostMapping("/open")
    @PreAuthorize("hasRole('SALE')")
    public ResponseEntity<CashShiftDTO> openShift(Authentication authentication,
                                                  @RequestBody(required = false) OpenShiftDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.status(201).body(cashShiftService.openShift(email, request));
    }

    @PostMapping("/current/close")
    @PreAuthorize("hasRole('SALE')")
    public ResponseEntity<CashShiftDTO> closeShift(Authentication authentication,
                                                   @RequestBody(required = false) CloseShiftDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(cashShiftService.closeCurrentShift(email, request));
    }

    @GetMapping
    public ResponseEntity<CashShiftPageDTO> searchShifts(
            Authentication authentication,
            @RequestParam(required = false) Integer staffId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        String email = (String) authentication.getPrincipal();
        boolean isAdmin = hasAdminRole(authentication);
        return ResponseEntity.ok(cashShiftService.searchShifts(email, isAdmin, staffId, from, to, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<CashShiftDTO> getShift(Authentication authentication, @PathVariable int id) {
        String email = (String) authentication.getPrincipal();
        boolean isAdmin = hasAdminRole(authentication);
        return ResponseEntity.ok(cashShiftService.getShift(id, email, isAdmin));
    }

    private boolean hasAdminRole(Authentication authentication) {
        for (GrantedAuthority authority : authentication.getAuthorities()) {
            if ("ROLE_ADMIN".equals(authority.getAuthority())) {
                return true;
            }
        }
        return false;
    }
}
