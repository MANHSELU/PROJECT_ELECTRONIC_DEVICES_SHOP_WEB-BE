package Controller.product;

import DTO.AddCartItemDTO;
import DTO.CartDTO;
import DTO.UpdateCartItemDTO;
import Interface.CartService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/cart")
@PreAuthorize("hasRole('MEMBER')")
public class CartController {
    @Autowired
    private CartService cartService;

    @GetMapping
    public ResponseEntity<?> getCart(Authentication authentication) {
        String email = (String) authentication.getPrincipal();
        CartDTO cart = cartService.getCart(email);
        return ResponseEntity.ok(cart);
    }

    @PostMapping("/items")
    public ResponseEntity<?> addItem(Authentication authentication, @RequestBody AddCartItemDTO dto) {
        String email = (String) authentication.getPrincipal();
        cartService.addItem(email, dto.getProductId(), dto.getQuantity());
        return ResponseEntity.status(201).body(Map.of("message", "Successfully added to cart"));
    }

    @PatchMapping("/items/{id}")
    public ResponseEntity<?> updateItem(Authentication authentication, @PathVariable int id,
                                        @RequestBody UpdateCartItemDTO dto) {
        String email = (String) authentication.getPrincipal();
        cartService.updateItem(email, id, dto.getQuantity());
        return ResponseEntity.ok(Map.of("message", "Cart item updated"));
    }

    @DeleteMapping("/items/{id}")
    public ResponseEntity<?> removeItem(Authentication authentication, @PathVariable int id) {
        String email = (String) authentication.getPrincipal();
        cartService.removeItem(email, id);
        return ResponseEntity.ok(Map.of("message", "Cart item removed"));
    }

    @DeleteMapping
    public ResponseEntity<?> clearCart(Authentication authentication) {
        String email = (String) authentication.getPrincipal();
        cartService.clearCart(email);
        return ResponseEntity.ok(Map.of("message", "Cart cleared"));
    }
}
