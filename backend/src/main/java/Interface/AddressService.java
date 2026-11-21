package Interface;

import DTO.AddressDTO;
import DTO.AddressRequestDTO;

import java.util.List;

public interface AddressService {
    List<AddressDTO> getMyAddresses(String email);

    AddressDTO createAddress(String email, AddressRequestDTO request);

    AddressDTO updateAddress(String email, int id, AddressRequestDTO request);

    void deleteAddress(String email, int id);

    AddressDTO setDefault(String email, int id);
}
