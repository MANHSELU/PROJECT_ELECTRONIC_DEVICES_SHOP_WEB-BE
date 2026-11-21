package DTO;

// Dữ liệu client gửi lên khi tạo hoặc sửa đánh giá
public class ReviewDTO {
    private int rating;
    private String comment;

    public int getRating() {
        return rating;
    }

    public void setRating(int rating) {
        this.rating = rating;
    }

    public String getComment() {
        return comment;
    }

    public void setComment(String comment) {
        this.comment = comment;
    }
}
