package Interface;

import DTO.StockMovementPageDTO;
import Model.Products;
import Model.StockMovement;

public interface StockLedgerService {
    boolean decrease(Products product, int quantity, StockMovement.Type type, String refType, Integer refId,
                     String actorEmail, String reason);

    void increase(Products product, int quantity, StockMovement.Type type, String refType, Integer refId,
                  String actorEmail, String reason);

    void recordInitialStock(Products product, String actorEmail);

    StockMovementPageDTO listMovements(int productId, int page, int size);
}
