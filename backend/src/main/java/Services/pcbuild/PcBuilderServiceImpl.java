package Services.pcbuild;

import DTO.PcBuildCheckRequestDTO;
import DTO.PcBuildCheckResultDTO;
import DTO.PcBuildIssueDTO;
import DTO.PcBuildItemDTO;
import DTO.PcPartDTO;
import DTO.PcSlotDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.PcBuilderService;
import Mapper.PcBuildMapper;
import Model.BuildSlot;
import Model.Category;
import Model.Products;
import Repository.category.CategoryRepository;
import Repository.pcbuild.PcPartRepository;
import Repository.product.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class PcBuilderServiceImpl implements PcBuilderService {
    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private PcPartRepository pcPartRepository;
    @Autowired
    private PcPartLoader pcPartLoader;
    @Autowired
    private PcBuildChecker pcBuildChecker;
    @Autowired
    private PcBuildMapper pcBuildMapper;

    @Override
    public List<PcSlotDTO> getSlots() {
        List<Category> categories = categoryRepository.findAll();
        List<PcSlotDTO> result = new ArrayList<>();
        for (BuildSlot slot : BuildSlot.values()) {
            List<Integer> categoryIds = collectCategoryIds(categories, slot);
            result.add(pcBuildMapper.toSlotDTO(slot, categoryIds));
        }
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public List<PcPartDTO> getParts(String slotText, String keyword, String selected) {
        BuildSlot slot = BuildSlot.fromText(slotText);
        if (slot == null) {
            throw new AppException(ErrorCode.PC_BUILD_SLOT_INVALID);
        }
        List<Integer> categoryIds = collectCategoryIds(categoryRepository.findAll(), slot);
        if (categoryIds.isEmpty()) {
            return new ArrayList<>();
        }
        String searchText = "";
        if (keyword != null) {
            searchText = keyword.trim();
        }
        List<PcPartInfo> otherParts = loadSelectedParts(selected, slot);
        List<Products> products = pcPartRepository.findActiveParts(categoryIds, searchText);
        List<PcPartDTO> compatibleParts = new ArrayList<>();
        List<PcPartDTO> incompatibleParts = new ArrayList<>();
        for (Products product : products) {
            PcPartDTO dto = checkCandidate(product, slot, otherParts);
            if (dto.isCompatible()) {
                compatibleParts.add(dto);
            } else {
                incompatibleParts.add(dto);
            }
        }
        List<PcPartDTO> result = new ArrayList<>();
        result.addAll(compatibleParts);
        result.addAll(incompatibleParts);
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public PcBuildCheckResultDTO checkBuild(PcBuildCheckRequestDTO request) {
        List<PcBuildItemDTO> items = new ArrayList<>();
        if (request != null && request.getItems() != null) {
            items = request.getItems();
        }
        List<PcPartInfo> parts = new ArrayList<>();
        for (PcBuildItemDTO item : items) {
            parts.add(loadItem(item));
        }
        return pcBuildChecker.check(parts);
    }

    private PcPartInfo loadItem(PcBuildItemDTO item) {
        if (item == null || item.getQuantity() < 1) {
            throw new AppException(ErrorCode.PC_BUILD_ITEM_INVALID);
        }
        Products product = productRepository.findById(item.getProductId()).orElse(null);
        if (product == null) {
            throw new AppException(ErrorCode.PC_BUILD_ITEM_INVALID);
        }
        return pcPartLoader.load(product, item.getQuantity());
    }

    private PcPartDTO checkCandidate(Products product, BuildSlot slot, List<PcPartInfo> otherParts) {
        PcPartInfo candidate = pcPartLoader.load(product, 1);
        List<PcPartInfo> parts = new ArrayList<>();
        parts.addAll(otherParts);
        parts.add(candidate);
        PcBuildCheckResultDTO result = pcBuildChecker.check(parts);
        String reason = "";
        for (PcBuildIssueDTO issue : result.getIssues()) {
            if (!PcBuildChecker.ERROR.equals(issue.getLevel())) {
                continue;
            }
            if (!issue.getSlots().contains(slot.name())) {
                continue;
            }
            if (!reason.isEmpty()) {
                reason = reason + "; ";
            }
            reason = reason + issue.getMessage();
        }
        boolean compatible = reason.isEmpty();
        if (compatible) {
            return pcBuildMapper.toPartDTO(candidate, true, null);
        }
        return pcBuildMapper.toPartDTO(candidate, false, reason);
    }

    private List<PcPartInfo> loadSelectedParts(String selected, BuildSlot pickingSlot) {
        List<PcPartInfo> parts = new ArrayList<>();
        List<Integer> productIds = parseIds(selected);
        for (Integer productId : productIds) {
            Products product = productRepository.findById(productId).orElse(null);
            if (product == null) {
                continue;
            }
            PcPartInfo part = pcPartLoader.load(product, 1);
            if (part.getSlot() == null || part.getSlot() == pickingSlot) {
                continue;
            }
            parts.add(part);
        }
        return parts;
    }

    private List<Integer> parseIds(String text) {
        List<Integer> ids = new ArrayList<>();
        if (text == null || text.trim().isEmpty()) {
            return ids;
        }
        String[] pieces = text.split(",");
        for (String piece : pieces) {
            String value = piece.trim();
            if (value.isEmpty()) {
                continue;
            }
            try {
                ids.add(Integer.parseInt(value));
            } catch (NumberFormatException ex) {
                throw new AppException(ErrorCode.PC_BUILD_ITEM_INVALID);
            }
        }
        return ids;
    }

    private List<Integer> collectCategoryIds(List<Category> categories, BuildSlot slot) {
        List<Integer> ids = new ArrayList<>();
        for (Category category : categories) {
            if (slot.name().equals(category.getBuildSlot())) {
                ids.add(category.getCategory_id());
            }
        }
        for (int i = 0; i < ids.size(); i++) {
            int parentId = ids.get(i);
            for (Category category : categories) {
                if (isChildWithoutOwnSlot(category, parentId) && !ids.contains(category.getCategory_id())) {
                    ids.add(category.getCategory_id());
                }
            }
        }
        return ids;
    }

    private boolean isChildWithoutOwnSlot(Category category, int parentId) {
        if (category.getParent() == null) {
            return false;
        }
        if (category.getParent().getCategory_id() != parentId) {
            return false;
        }
        return category.getBuildSlot() == null || category.getBuildSlot().isEmpty();
    }
}
