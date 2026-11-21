package Controller.product;

import DTO.ReviewDTO;
import DTO.ReviewItemDTO;
import DTO.ReviewPageDTO;
import Interface.ReviewService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class ReviewController {
    @Autowired
    private ReviewService reviewService;

    // Công khai: xem đánh giá của sản phẩm
    @GetMapping("/products/{productId}/reviews")
    public ResponseEntity<ReviewPageDTO> getReviews(@PathVariable int productId,
                                                    @RequestParam(defaultValue = "0") int page,
                                                    @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(reviewService.getReviews(productId, page, size));
    }

    @PostMapping("/products/{productId}/reviews")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<ReviewItemDTO> addReview(Authentication authentication, @PathVariable int productId,
                                                   @RequestBody ReviewDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.status(201).body(reviewService.addReview(email, productId, request));
    }

    @PatchMapping("/reviews/{reviewId}")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<ReviewItemDTO> updateReview(Authentication authentication, @PathVariable int reviewId,
                                                      @RequestBody ReviewDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(reviewService.updateReview(email, reviewId, request));
    }

    @DeleteMapping("/reviews/{reviewId}")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<Void> deleteReview(Authentication authentication, @PathVariable int reviewId) {
        String email = (String) authentication.getPrincipal();
        reviewService.deleteReview(email, reviewId);
        return ResponseEntity.noContent().build();
    }
}
