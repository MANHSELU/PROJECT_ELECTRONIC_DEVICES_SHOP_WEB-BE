package Interface;

import DTO.PublicQuoteDTO;
import DTO.QuoteDTO;
import DTO.QuotePageDTO;
import DTO.QuoteRequestDTO;
import Model.Order;

public interface QuoteService {
    QuotePageDTO listQuotes(String status, String keyword, int page, int size);

    QuoteDTO getQuote(int id);

    QuoteDTO createQuote(String actorEmail, QuoteRequestDTO request);

    QuoteDTO updateQuote(int id, QuoteRequestDTO request);

    QuoteDTO sendQuote(int id);

    QuoteDTO cancelQuote(int id);

    PublicQuoteDTO viewQuote(String shareToken);

    void markOrdered(int quoteId, Order order);

    int expireOverdueQuotes();
}
