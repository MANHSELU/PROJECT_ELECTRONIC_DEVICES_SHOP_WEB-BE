package Controller.product;

import DTO.AddToCartDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Model.Users;
import Repository.user.UserRepository;
import Services.user.UserServiceImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AddTooShoppingCartController {
    @Autowired
    private UserServiceImpl userServiceImpl;
    @Autowired
    private UserRepository userRepository;

    @PostMapping("/addToCart")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<?> addToShoppingCart(Authentication authentication, @RequestBody AddToCartDTO addToCartDTO) {
        try {
            String email = (String) authentication.getPrincipal();
            Users users = userRepository.findByEmail(email);
            userServiceImpl.addToCart(users.getUser_id(), addToCartDTO);
            return ResponseEntity.status(201).body(Map.of("message", "Successfully added to cart"));
        } catch (AppException ex) {
            ErrorCode code = ex.getErrorCode();
            return ResponseEntity.status(code.getStatusCode()).body(Map.of("code", code.getCode(), "message", code.getMessage()));
        }
    }
}
