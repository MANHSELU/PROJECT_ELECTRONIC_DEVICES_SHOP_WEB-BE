package DTO;


public class AddToCartDTO {
    private int product_id;

    public AddToCartDTO(int product_id) {
        this.product_id = product_id;
    }

    public int getProduct_id() {
        return product_id;
    }

    public void setProduct_id(int product_id) {
        this.product_id = product_id;
    }


}
