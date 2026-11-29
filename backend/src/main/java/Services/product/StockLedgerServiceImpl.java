package Services.product;

import DTO.StockMovementPageDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.StockLedgerService;
import Mapper.StockMovementMapper;
import Model.Products;
import Model.StockMovement;
import Model.Users;
import Repository.product.ProductRepository;
import Repository.product.StockMovementRepository;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class StockLedgerServiceImpl implements StockLedgerService {
    private static final String INITIAL_STOCK_REASON = "Tồn đầu kỳ";

    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private StockMovementRepository stockMovementRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private StockMovementMapper stockMovementMapper;

    @Override
    @Transactional
    public boolean decrease(Products product, int quantity, StockMovement.Type type, String refType, Integer refId,
                            String actorEmail, String reason) {
        if (product == null || quantity < 1) {
            return false;
        }
        int updatedRows = productRepository.decreaseStock(product.getProduct_id(), quantity);
        if (updatedRows == 0) {
            return false;
        }
        writeMovement(product, -quantity, type, refType, refId, actorEmail, reason);
        return true;
    }

    @Override
    @Transactional
    public void increase(Products product, int quantity, StockMovement.Type type, String refType, Integer refId,
                         String actorEmail, String reason) {
        if (product == null || quantity < 1) {
            throw new AppException(ErrorCode.STOCK_CHANGE_INVALID);
        }
        productRepository.increaseStock(product.getProduct_id(), quantity);
        writeMovement(product, quantity, type, refType, refId, actorEmail, reason);
    }

    @Override
    @Transactional
    public void recordInitialStock(Products product, String actorEmail) {
        if (product == null || product.getQuantity() < 1) {
            return;
        }
        StockMovement movement = new StockMovement();
        movement.setProduct(product);
        movement.setType(StockMovement.Type.ADJUSTMENT);
        movement.setQuantityChange(product.getQuantity());
        movement.setQuantityAfter(product.getQuantity());
        movement.setReason(INITIAL_STOCK_REASON);
        movement.setRefType("PRODUCT");
        movement.setRefId(product.getProduct_id());
        movement.setCreatedBy(findActor(actorEmail));
        movement.setCreatedAt(LocalDateTime.now());
        stockMovementRepository.save(movement);
    }

    @Override
    @Transactional(readOnly = true)
    public StockMovementPageDTO listMovements(int productId, int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new AppException(ErrorCode.STOCK_PAGING_INVALID);
        }
        if (!productRepository.existsById(productId)) {
            throw new AppException(ErrorCode.PRODUCT_NOT_FOUND);
        }
        Page<StockMovement> result = stockMovementRepository.findPageOfProduct(productId, PageRequest.of(page, size));
        return stockMovementMapper.toPageDTO(result);
    }

    private void writeMovement(Products product, int change, StockMovement.Type type, String refType, Integer refId,
                               String actorEmail, String reason) {
        Integer quantityAfter = productRepository.findQuantityById(product.getProduct_id());
        StockMovement movement = new StockMovement();
        movement.setProduct(product);
        movement.setType(type);
        movement.setQuantityChange(change);
        if (quantityAfter == null) {
            movement.setQuantityAfter(0);
        } else {
            movement.setQuantityAfter(quantityAfter);
        }
        movement.setReason(reason);
        movement.setRefType(refType);
        movement.setRefId(refId);
        movement.setCreatedBy(findActor(actorEmail));
        movement.setCreatedAt(LocalDateTime.now());
        stockMovementRepository.save(movement);
    }

    private Users findActor(String actorEmail) {
        if (actorEmail == null || actorEmail.trim().isEmpty()) {
            return null;
        }
        return userRepository.findByEmail(actorEmail);
    }
}
