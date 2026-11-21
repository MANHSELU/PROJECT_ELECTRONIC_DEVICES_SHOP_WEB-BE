package Mapper;

import DTO.AddressDTO;
import Model.Address;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class AddressMapper {

    public AddressDTO toDTO(Address address) {
        AddressDTO dto = new AddressDTO();
        dto.setId(address.getId());
        dto.setReceiverName(address.getReceiverName());
        dto.setPhone(address.getPhone());
        dto.setAddressLine(address.getAddressLine());
        dto.setIsDefault(address.isDefault());
        return dto;
    }

    public List<AddressDTO> toDTOList(List<Address> addresses) {
        List<AddressDTO> result = new ArrayList<>();
        for (Address address : addresses) {
            result.add(toDTO(address));
        }
        return result;
    }
}
