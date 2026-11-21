package DTO;

public class FavouriteToggleDTO {
    private boolean favourite;

    public FavouriteToggleDTO() {
    }

    public FavouriteToggleDTO(boolean favourite) {
        this.favourite = favourite;
    }

    public boolean isFavourite() {
        return favourite;
    }

    public void setFavourite(boolean favourite) {
        this.favourite = favourite;
    }
}
