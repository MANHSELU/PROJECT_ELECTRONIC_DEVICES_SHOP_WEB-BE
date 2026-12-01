package Model;

import jakarta.persistence.*;

@Entity
public class Category {
    @Id
    @Column(name = "category_id")
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int category_id;
    @Column(name = "category_name")
    private String category_name;
    // Danh mục cha, null nghĩa là danh mục gốc
    @ManyToOne
    @JoinColumn(name = "parent_id")
    private Category parent;
    @Column(name = "slug", length = 120, unique = true, nullable = false)
    private String slug;
    @Column(name = "sort_order")
    private int sort_order = 0;
    @Column(name = "build_slot", length = 20)
    private String buildSlot;

    public Category() {
    }

    public String getBuildSlot() {
        return buildSlot;
    }

    public void setBuildSlot(String buildSlot) {
        this.buildSlot = buildSlot;
    }

    public Category(int category_id, String category_name) {
        this.category_id = category_id;
        this.category_name = category_name;
    }

    public int getCategory_id() {
        return category_id;
    }

    public void setCategory_id(int category_id) {
        this.category_id = category_id;
    }

    public String getCategory_name() {
        return category_name;
    }

    public void setCategory_name(String category_name) {
        this.category_name = category_name;
    }

    public Category getParent() {
        return parent;
    }

    public void setParent(Category parent) {
        this.parent = parent;
    }

    public String getSlug() {
        return slug;
    }

    public void setSlug(String slug) {
        this.slug = slug;
    }

    public int getSort_order() {
        return sort_order;
    }

    public void setSort_order(int sort_order) {
        this.sort_order = sort_order;
    }
}
