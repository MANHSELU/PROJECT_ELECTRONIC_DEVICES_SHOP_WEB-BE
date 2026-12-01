package Services.pcbuild;

import DTO.PcBuildDTO;
import DTO.PcBuildItemDTO;
import DTO.PcBuildLineDTO;
import DTO.PcBuildRequestDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.PcBuildService;
import Mapper.PcBuildMapper;
import Model.BuildSlot;
import Model.PcBuild;
import Model.PcBuildLine;
import Model.Products;
import Model.Users;
import Repository.pcbuild.PcBuildLineRepository;
import Repository.pcbuild.PcBuildRepository;
import Repository.product.ProductRepository;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class PcBuildServiceImpl implements PcBuildService {
    @Autowired
    private PcBuildRepository pcBuildRepository;
    @Autowired
    private PcBuildLineRepository pcBuildLineRepository;
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PcPartLoader pcPartLoader;
    @Autowired
    private PcBuildMapper pcBuildMapper;

    @Override
    @Transactional(readOnly = true)
    public List<PcBuildDTO> listBuilds(String email) {
        Users user = findUser(email);
        List<PcBuild> builds;
        if (isAdmin(user)) {
            builds = pcBuildRepository.findAllNewestFirst();
        } else {
            builds = pcBuildRepository.findTemplatesOrOwnedBy(user);
        }
        List<PcBuildDTO> result = new ArrayList<>();
        for (PcBuild build : builds) {
            result.add(toDTO(build, user));
        }
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public PcBuildDTO getBuild(String email, int id) {
        Users user = findUser(email);
        PcBuild build = findBuildOrThrow(id);
        if (!canView(build, user)) {
            throw new AppException(ErrorCode.PC_BUILD_FORBIDDEN);
        }
        return toDTO(build, user);
    }

    @Override
    @Transactional
    public PcBuildDTO createBuild(String email, PcBuildRequestDTO request) {
        Users user = findUser(email);
        List<Products> products = validateRequest(request, user);
        PcBuild build = new PcBuild();
        build.setCreatedBy(user);
        build.setCreatedAt(LocalDateTime.now());
        fillBuild(build, request);
        pcBuildRepository.save(build);
        saveLines(build, request.getItems(), products);
        return toDTO(build, user);
    }

    @Override
    @Transactional
    public PcBuildDTO updateBuild(String email, int id, PcBuildRequestDTO request) {
        Users user = findUser(email);
        PcBuild build = findBuildOrThrow(id);
        if (!canEdit(build, user)) {
            throw new AppException(ErrorCode.PC_BUILD_FORBIDDEN);
        }
        List<Products> products = validateRequest(request, user);
        fillBuild(build, request);
        build.setUpdatedAt(LocalDateTime.now());
        pcBuildRepository.save(build);
        pcBuildLineRepository.deleteLinesOfBuild(build);
        saveLines(build, request.getItems(), products);
        return toDTO(build, user);
    }

    @Override
    @Transactional
    public void deleteBuild(String email, int id) {
        Users user = findUser(email);
        PcBuild build = findBuildOrThrow(id);
        if (!canEdit(build, user)) {
            throw new AppException(ErrorCode.PC_BUILD_FORBIDDEN);
        }
        pcBuildLineRepository.deleteLinesOfBuild(build);
        pcBuildRepository.delete(build);
    }

    private List<Products> validateRequest(PcBuildRequestDTO request, Users user) {
        if (request == null || request.getName() == null || request.getName().trim().isEmpty()) {
            throw new AppException(ErrorCode.PC_BUILD_NAME_REQUIRED);
        }
        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new AppException(ErrorCode.PC_BUILD_NAME_REQUIRED);
        }
        if (Boolean.TRUE.equals(request.getTemplate()) && !isAdmin(user)) {
            throw new AppException(ErrorCode.PC_BUILD_TEMPLATE_FORBIDDEN);
        }
        List<Products> products = new ArrayList<>();
        for (PcBuildItemDTO item : request.getItems()) {
            if (item == null || item.getQuantity() < 1) {
                throw new AppException(ErrorCode.PC_BUILD_ITEM_INVALID);
            }
            Products product = productRepository.findById(item.getProductId()).orElse(null);
            if (product == null) {
                throw new AppException(ErrorCode.PC_BUILD_ITEM_INVALID);
            }
            products.add(product);
        }
        return products;
    }

    private void fillBuild(PcBuild build, PcBuildRequestDTO request) {
        build.setName(request.getName().trim());
        build.setNote(request.getNote());
        build.setTemplate(Boolean.TRUE.equals(request.getTemplate()));
    }

    private void saveLines(PcBuild build, List<PcBuildItemDTO> items, List<Products> products) {
        for (int i = 0; i < items.size(); i++) {
            PcBuildLine line = new PcBuildLine();
            line.setBuild(build);
            line.setProduct(products.get(i));
            line.setQuantity(items.get(i).getQuantity());
            line.setSortOrder(i + 1);
            pcBuildLineRepository.save(line);
        }
    }

    private PcBuildDTO toDTO(PcBuild build, Users user) {
        List<PcBuildLine> lines = pcBuildLineRepository.findLinesOfBuild(build);
        List<PcBuildLineDTO> lineDTOs = new ArrayList<>();
        for (PcBuildLine line : lines) {
            BuildSlot slot = pcPartLoader.findSlotOfCategory(line.getProduct().getCategory());
            lineDTOs.add(pcBuildMapper.toLineDTO(line, slot));
        }
        return pcBuildMapper.toBuildDTO(build, lineDTOs, canEdit(build, user));
    }

    private Users findUser(String email) {
        Users user = userRepository.findByEmail(email);
        if (user == null) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        return user;
    }

    private PcBuild findBuildOrThrow(int id) {
        PcBuild build = pcBuildRepository.findById(id).orElse(null);
        if (build == null) {
            throw new AppException(ErrorCode.PC_BUILD_NOT_FOUND);
        }
        return build;
    }

    private boolean isAdmin(Users user) {
        return user.getRole() == Users.Role.ADMIN;
    }

    private boolean isOwner(PcBuild build, Users user) {
        if (build.getCreatedBy() == null) {
            return false;
        }
        return build.getCreatedBy().getUser_id() == user.getUser_id();
    }

    private boolean canView(PcBuild build, Users user) {
        return isAdmin(user) || build.isTemplateBuild() || isOwner(build, user);
    }

    private boolean canEdit(PcBuild build, Users user) {
        return isAdmin(user) || isOwner(build, user);
    }
}
