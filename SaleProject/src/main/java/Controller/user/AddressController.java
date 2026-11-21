package Controller.user;

import DTO.AddressDTO;
import DTO.AddressRequestDTO;
import Interface.AddressService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/addresses")
@PreAuthorize("hasRole('MEMBER')")
public class AddressController {
    @Autowired
    private AddressService addressService;

    @GetMapping
    public ResponseEntity<List<AddressDTO>> getMyAddresses(Authentication authentication) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(addressService.getMyAddresses(email));
    }

    @PostMapping
    public ResponseEntity<AddressDTO> createAddress(Authentication authentication,
                                                    @RequestBody AddressRequestDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.status(201).body(addressService.createAddress(email, request));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<AddressDTO> updateAddress(Authentication authentication, @PathVariable int id,
                                                    @RequestBody AddressRequestDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(addressService.updateAddress(email, id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAddress(Authentication authentication, @PathVariable int id) {
        String email = (String) authentication.getPrincipal();
        addressService.deleteAddress(email, id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/default")
    public ResponseEntity<AddressDTO> setDefault(Authentication authentication, @PathVariable int id) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(addressService.setDefault(email, id));
    }
}
