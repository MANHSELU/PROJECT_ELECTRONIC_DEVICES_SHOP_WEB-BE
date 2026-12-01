package DTO;

import java.time.LocalDate;

public class CustomerNoteRequestDTO {
    private String content;
    private LocalDate followUpDate;

    public CustomerNoteRequestDTO() {
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public LocalDate getFollowUpDate() {
        return followUpDate;
    }

    public void setFollowUpDate(LocalDate followUpDate) {
        this.followUpDate = followUpDate;
    }
}
