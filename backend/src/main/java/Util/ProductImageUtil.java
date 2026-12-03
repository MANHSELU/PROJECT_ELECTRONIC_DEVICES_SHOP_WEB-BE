package Util;

import Model.Images;
import Model.Products;

import java.util.List;

public class ProductImageUtil {
    public static String getFirstImageUrl(Products product) {
        if (product == null) {
            return null;
        }
        List<Images> images = product.getImages();
        if (images == null || images.isEmpty()) {
            return null;
        }
        return images.get(0).getImg_url();
    }
}
