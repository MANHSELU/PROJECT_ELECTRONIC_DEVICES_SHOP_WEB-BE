package Controller.admin;

import DTO.QuoteDTO;
import DTO.QuotePageDTO;
import DTO.QuoteRequestDTO;
import Interface.QuoteService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/quotes")
@PreAuthorize("hasAnyRole('ADMIN','SALE')")
public class AdminQuoteController {
    @Autowired
    private QuoteService quoteService;

    @GetMapping
    public ResponseEntity<QuotePageDTO> getQuotes(@RequestParam(required = false) String status,
                                                  @RequestParam(required = false) String keyword,
                                                  @RequestParam(defaultValue = "0") int page,
                                                  @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(quoteService.listQuotes(status, keyword, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<QuoteDTO> getQuote(@PathVariable int id) {
        return ResponseEntity.ok(quoteService.getQuote(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('SALE')")
    public ResponseEntity<QuoteDTO> createQuote(Authentication authentication, @RequestBody QuoteRequestDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.status(201).body(quoteService.createQuote(email, request));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('SALE')")
    public ResponseEntity<QuoteDTO> updateQuote(@PathVariable int id, @RequestBody QuoteRequestDTO request) {
        return ResponseEntity.ok(quoteService.updateQuote(id, request));
    }

    @PostMapping("/{id}/send")
    @PreAuthorize("hasRole('SALE')")
    public ResponseEntity<QuoteDTO> sendQuote(@PathVariable int id) {
        return ResponseEntity.ok(quoteService.sendQuote(id));
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasRole('SALE')")
    public ResponseEntity<QuoteDTO> cancelQuote(@PathVariable int id) {
        return ResponseEntity.ok(quoteService.cancelQuote(id));
    }
}
