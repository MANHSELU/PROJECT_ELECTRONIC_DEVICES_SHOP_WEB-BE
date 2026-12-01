package Services.pcbuild;

import Model.BuildSlot;
import Model.Category;
import Model.ProductAttribute;
import Model.Products;
import Repository.product.ProductAttributeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class PcPartLoader {
    @Autowired
    private ProductAttributeRepository productAttributeRepository;

    public PcPartInfo load(Products product, int quantity) {
        BuildSlot slot = findSlotOfCategory(product.getCategory());
        PcPartInfo part = new PcPartInfo(product, slot, quantity);
        List<ProductAttribute> attributes = productAttributeRepository.findByProduct(product);
        for (ProductAttribute attribute : attributes) {
            part.getAttributes().put(attribute.getAttr_name().trim(), attribute.getAttr_value());
        }
        return part;
    }

    public BuildSlot findSlotOfCategory(Category category) {
        Category current = category;
        while (current != null) {
            BuildSlot slot = BuildSlot.fromText(current.getBuildSlot());
            if (slot != null) {
                return slot;
            }
            current = current.getParent();
        }
        return null;
    }
}
