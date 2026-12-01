package Model;

import jakarta.persistence.*;

@Entity
@Table(name = "pc_build_line")
public class PcBuildLine {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "pc_build_line_id")
    private int id;
    @ManyToOne
    @JoinColumn(name = "pc_build_id")
    private PcBuild build;
    @ManyToOne
    @JoinColumn(name = "product_id")
    private Products product;
    @Column(name = "quantity")
    private int quantity;
    @Column(name = "sort_order")
    private int sortOrder;

    public PcBuildLine() {
    }

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public PcBuild getBuild() {
        return build;
    }

    public void setBuild(PcBuild build) {
        this.build = build;
    }

    public Products getProduct() {
        return product;
    }

    public void setProduct(Products product) {
        this.product = product;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }
}
