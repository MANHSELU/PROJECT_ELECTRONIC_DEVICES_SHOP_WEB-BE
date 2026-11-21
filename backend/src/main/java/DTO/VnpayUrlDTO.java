package DTO;

public class VnpayUrlDTO {
    private String paymentUrl;

    public VnpayUrlDTO() {
    }

    public VnpayUrlDTO(String paymentUrl) {
        this.paymentUrl = paymentUrl;
    }

    public String getPaymentUrl() {
        return paymentUrl;
    }

    public void setPaymentUrl(String paymentUrl) {
        this.paymentUrl = paymentUrl;
    }
}
