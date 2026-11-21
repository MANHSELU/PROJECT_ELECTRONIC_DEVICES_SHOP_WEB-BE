package DTO;

import com.fasterxml.jackson.annotation.JsonProperty;

// Phản hồi cho VNPay: {"RspCode":"00","Message":"Confirm Success"}
public class VnpayIpnResponseDTO {
    @JsonProperty("RspCode")
    private String rspCode;
    @JsonProperty("Message")
    private String message;

    public VnpayIpnResponseDTO() {
    }

    public VnpayIpnResponseDTO(String rspCode, String message) {
        this.rspCode = rspCode;
        this.message = message;
    }

    public String getRspCode() {
        return rspCode;
    }

    public void setRspCode(String rspCode) {
        this.rspCode = rspCode;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
