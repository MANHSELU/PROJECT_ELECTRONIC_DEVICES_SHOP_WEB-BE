package Services.admin;

import DTO.AdminUserDTO;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class GetAllUserServices {
    @Autowired
    private UserRepository userRepository;

    public List<AdminUserDTO> findAllUser() {
        return userRepository.FindAll().stream().map(AdminUserDTO::new).toList();
    }
}
