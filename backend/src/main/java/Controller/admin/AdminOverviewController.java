package Controller.admin;

import DTO.SaleOverviewDTO;
import Interface.SaleOverviewService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/overview")
@PreAuthorize("hasAnyRole('ADMIN','SALE')")
public class AdminOverviewController {
    @Autowired
    private SaleOverviewService saleOverviewService;

    @GetMapping
    public ResponseEntity<SaleOverviewDTO> getOverview(Authentication authentication,
                                                       @RequestParam(defaultValue = "30d") String period,
                                                       @RequestParam(required = false) Integer staffId) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(saleOverviewService.getOverview(email, period, staffId));
    }
}
