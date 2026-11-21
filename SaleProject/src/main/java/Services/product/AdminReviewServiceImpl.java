package Services.product;

import DTO.AdminReviewDTO;
import DTO.AdminReviewPageDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.AdminReviewService;
import Mapper.AdminReviewMapper;
import Model.Reviews;
import Repository.product.ReviewRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class AdminReviewServiceImpl implements AdminReviewService {
    @Autowired
    private ReviewRepository reviewRepository;
    @Autowired
    private AdminReviewMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public AdminReviewPageDTO getReviews(Integer productId, Integer rating, int page, int size) {
        // Kiểm tra tham số phân trang
        if (page < 0 || size < 1 || size > 100) {
            throw new AppException(ErrorCode.REVIEW_PAGING_INVALID);
        }
        // Thứ tự mới nhất trước đã nằm trong câu query, nên không truyền Sort
        Pageable pageable = PageRequest.of(page, size);
        Page<Reviews> result = reviewRepository.searchForAdmin(productId, rating, pageable);
        List<AdminReviewDTO> items = new ArrayList<>();
        for (Reviews review : result.getContent()) {
            items.add(mapper.toDTO(review));
        }
        return new AdminReviewPageDTO(items, page, size, result.getTotalElements(), result.getTotalPages());
    }

    @Override
    @Transactional
    public void deleteReview(int id) {
        // Admin được xóa đánh giá của bất kỳ ai
        Reviews review = reviewRepository.findById(id).orElse(null);
        if (review == null) {
            throw new AppException(ErrorCode.REVIEW_NOT_FOUND);
        }
        reviewRepository.delete(review);
    }
}
