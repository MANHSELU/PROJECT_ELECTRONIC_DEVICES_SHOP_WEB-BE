package Interface;

import DTO.CustomerFollowUpDTO;
import DTO.CustomerNoteDTO;
import DTO.CustomerNoteRequestDTO;
import DTO.CustomerNoteUpdateDTO;
import DTO.CustomerProfileDetailDTO;
import DTO.CustomerProfilePageDTO;

import java.util.List;

public interface CustomerProfileService {
    CustomerProfilePageDTO searchProfiles(String keyword, String sort, int page, int size);

    CustomerProfileDetailDTO getProfile(String key);

    CustomerNoteDTO addNote(String email, String key, CustomerNoteRequestDTO request);

    CustomerNoteDTO updateNote(String email, int noteId, CustomerNoteUpdateDTO request);

    List<CustomerFollowUpDTO> getFollowUps(String email);
}
