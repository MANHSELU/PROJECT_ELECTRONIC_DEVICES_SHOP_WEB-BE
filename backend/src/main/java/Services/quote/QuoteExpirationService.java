package Services.quote;

import Interface.QuoteService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class QuoteExpirationService {
    @Autowired
    private QuoteService quoteService;

    @Scheduled(fixedDelay = 300000)
    public void expireOverdueQuotes() {
        try {
            quoteService.expireOverdueQuotes();
        } catch (Exception ex) {
            System.out.println("Không cập nhật được báo giá hết hạn: " + ex.getMessage());
        }
    }
}
