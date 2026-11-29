package Interface;

import DTO.LatestReviewDTO;
import DTO.ReviewDTO;
import DTO.ReviewItemDTO;
import DTO.ReviewPageDTO;

import java.util.List;

public interface ReviewService {
    ReviewPageDTO getReviews(int productId, int page, int size);
    ReviewItemDTO addReview(String email, int productId, ReviewDTO request);
    ReviewItemDTO updateReview(String email, int reviewId, ReviewDTO request);
    void deleteReview(String email, int reviewId);
    List<LatestReviewDTO> getLatestReviews(int limit);
}
