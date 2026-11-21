package Interface;

import DTO.AdminReviewPageDTO;

public interface AdminReviewService {
    AdminReviewPageDTO getReviews(Integer productId, Integer rating, int page, int size);

    void deleteReview(int id);
}
