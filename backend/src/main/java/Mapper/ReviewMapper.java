package Mapper;

import DTO.LatestReviewDTO;
import DTO.ReviewItemDTO;
import DTO.ReviewPageDTO;
import Model.Reviews;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class ReviewMapper {

    // Đổi một đánh giá sang DTO, chỉ lấy tên hiển thị, không lấy email
    public ReviewItemDTO toItemDTO(Reviews review) {
        ReviewItemDTO dto = new ReviewItemDTO();
        dto.setReviewId(review.getReview_id());
        dto.setUserName(review.getUser().getUser_name());
        dto.setRating(review.getRating());
        dto.setComment(review.getComment());
        dto.setCreatedAt(review.getCreateAt());
        dto.setUpdatedAt(review.getUpdatedAt());
        return dto;
    }

    // Đổi một trang đánh giá sang DTO kèm điểm trung bình và số lượt
    public ReviewPageDTO toPageDTO(Page<Reviews> page, double averageRating, long reviewCount) {
        List<ReviewItemDTO> items = new ArrayList<>();
        for (Reviews review : page.getContent()) {
            items.add(toItemDTO(review));
        }
        ReviewPageDTO dto = new ReviewPageDTO();
        dto.setItems(items);
        dto.setAverageRating(averageRating);
        dto.setReviewCount(reviewCount);
        dto.setPage(page.getNumber());
        dto.setSize(page.getSize());
        dto.setTotalElements(page.getTotalElements());
        dto.setTotalPages(page.getTotalPages());
        return dto;
    }

    public LatestReviewDTO toLatestDTO(Reviews review) {
        LatestReviewDTO dto = new LatestReviewDTO();
        dto.setReviewId(review.getReview_id());
        dto.setRating(review.getRating());
        dto.setComment(review.getComment());
        dto.setUserName(review.getUser().getUser_name());
        dto.setProductId(review.getProduct().getProduct_id());
        dto.setProductName(review.getProduct().getProduct_name());
        dto.setCreatedAt(review.getCreateAt());
        return dto;
    }
}
