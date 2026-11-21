package Controller.product;

import DTO.FavouriteProductDTO;
import DTO.FavouriteToggleDTO;
import Interface.FavouriteService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/favourites")
@PreAuthorize("hasRole('MEMBER')")
public class FavouriteController {
    @Autowired
    private FavouriteService favouriteService;

    @PostMapping("/{productId}")
    public ResponseEntity<FavouriteToggleDTO> toggleFavourite(Authentication authentication, @PathVariable int productId) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(favouriteService.toggleFavourite(email, productId));
    }

    @GetMapping
    public ResponseEntity<List<FavouriteProductDTO>> getFavourites(Authentication authentication) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(favouriteService.getFavourites(email));
    }
}
