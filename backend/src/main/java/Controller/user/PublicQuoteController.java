package Controller.user;

import DTO.PublicQuoteDTO;
import Interface.QuoteService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/quotes/view")
public class PublicQuoteController {
    @Autowired
    private QuoteService quoteService;

    @GetMapping("/{token}")
    public ResponseEntity<PublicQuoteDTO> viewQuote(@PathVariable String token) {
        return ResponseEntity.ok(quoteService.viewQuote(token));
    }
}
