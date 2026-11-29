package Services.product;

import DTO.LatestReviewDTO;
import DTO.ReviewDTO;
import DTO.ReviewItemDTO;
import DTO.ReviewPageDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.ReviewService;
import Mapper.ReviewMapper;
import Model.Order;
import Model.Products;
import Model.Reviews;
import Model.Users;
import Repository.product.OrderDetailRepository;
import Repository.product.ProductRepository;
import Repository.product.ReviewRepository;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class ReviewServiceImpl implements ReviewService {
    @Autowired
    private ReviewRepository reviewRepository;
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private OrderDetailRepository orderDetailRepository;
    @Autowired
    private ReviewMapper reviewMapper;

    @Override
    @Transactional(readOnly = true)
    public ReviewPageDTO getReviews(int productId, int page, int size) {
        // Kiểm tra sản phẩm tồn tại
        findProduct(productId);
        if (page < 0) {
            page = 0;
        }
        if (size < 1 || size > 50) {
            size = 10;
        }
        Page<Reviews> reviewPage = reviewRepository.findByProductId(productId, PageRequest.of(page, size));
        // Tính điểm trung bình, chưa có đánh giá thì là 0
        Double average = reviewRepository.averageRatingByProductId(productId);
        double averageRating = 0;
        if (average != null) {
            averageRating = Math.round(average * 10) / 10.0;
        }
        long reviewCount = reviewRepository.countByProductId(productId);
        return reviewMapper.toPageDTO(reviewPage, averageRating, reviewCount);
    }

    @Override
    @Transactional
    public ReviewItemDTO addReview(String email, int productId, ReviewDTO request) {
        checkRating(request.getRating());
        Users user = findUser(email);
        Products product = findProduct(productId);
        // Chỉ được đánh giá khi đã nhận hàng (đơn DELIVERED)
        long delivered = orderDetailRepository.countByUserAndProductAndStatus(
                user.getUser_id(), productId, Order.Status.DELIVERED);
        if (delivered == 0) {
            throw new AppException(ErrorCode.REVIEW_NOT_PURCHASED);
        }
        // Mỗi user chỉ có một đánh giá cho mỗi sản phẩm
        if (reviewRepository.countByUserAndProduct(user.getUser_id(), productId) > 0) {
            throw new AppException(ErrorCode.REVIEW_ALREADY_EXISTS);
        }
        Reviews review = new Reviews();
        review.setUser(user);
        review.setProduct(product);
        review.setRating(request.getRating());
        review.setComment(request.getComment());
        review.setCreateAt(LocalDateTime.now());
        review.setUpdatedAt(LocalDateTime.now());
        reviewRepository.save(review);
        return reviewMapper.toItemDTO(review);
    }

    @Override
    @Transactional
    public ReviewItemDTO updateReview(String email, int reviewId, ReviewDTO request) {
        checkRating(request.getRating());
        Reviews review = findOwnReview(email, reviewId);
        review.setRating(request.getRating());
        review.setComment(request.getComment());
        review.setUpdatedAt(LocalDateTime.now());
        reviewRepository.save(review);
        return reviewMapper.toItemDTO(review);
    }

    @Override
    @Transactional
    public void deleteReview(String email, int reviewId) {
        Reviews review = findOwnReview(email, reviewId);
        reviewRepository.delete(review);
    }

    @Override
    @Transactional(readOnly = true)
    public List<LatestReviewDTO> getLatestReviews(int limit) {
        if (limit < 1 || limit > 12) {
            throw new AppException(ErrorCode.LATEST_REVIEW_LIMIT_INVALID);
        }
        List<Reviews> reviews = reviewRepository.findLatestGoodReviews(PageRequest.of(0, limit));
        List<LatestReviewDTO> result = new ArrayList<>();
        for (Reviews review : reviews) {
            result.add(reviewMapper.toLatestDTO(review));
        }
        return result;
    }

    // Lấy đánh giá và kiểm tra đúng chủ sở hữu
    private Reviews findOwnReview(String email, int reviewId) {
        Users user = findUser(email);
        Reviews review = reviewRepository.findById(reviewId).orElse(null);
        if (review == null) {
            throw new AppException(ErrorCode.REVIEW_NOT_FOUND);
        }
        if (review.getUser().getUser_id() != user.getUser_id()) {
            throw new AppException(ErrorCode.REVIEW_NOT_OWNER);
        }
        return review;
    }

    private void checkRating(int rating) {
        if (rating < 1 || rating > 5) {
            throw new AppException(ErrorCode.INVALID_RATING);
        }
    }

    private Users findUser(String email) {
        Users user = userRepository.FindByEmail(email);
        if (user == null) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        return user;
    }

    private Products findProduct(int productId) {
        Products product = productRepository.FindById(productId);
        if (product == null) {
            throw new AppException(ErrorCode.PRODUCT_NOT_EXISTED);
        }
        return product;
    }
}
