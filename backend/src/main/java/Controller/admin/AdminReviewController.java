package Controller.admin;

import DTO.AdminReviewPageDTO;
import Interface.AdminReviewService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/reviews")
public class AdminReviewController {
    @Autowired
    private AdminReviewService adminReviewService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> getReviews(@RequestParam(required = false) Integer productId,
                                        @RequestParam(required = false) Integer rating,
                                        @RequestParam(defaultValue = "0") int page,
                                        @RequestParam(defaultValue = "20") int size) {
        AdminReviewPageDTO result = adminReviewService.getReviews(productId, rating, page, size);
        return ResponseEntity.ok(result);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> deleteReview(@PathVariable int id) {
        adminReviewService.deleteReview(id);
        return ResponseEntity.noContent().build();
    }
}
