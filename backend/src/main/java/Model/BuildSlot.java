package Model;

public enum BuildSlot {
    CPU("CPU"),
    MAINBOARD("Mainboard"),
    RAM("RAM"),
    VGA("Card màn hình"),
    STORAGE("Ổ cứng"),
    PSU("Nguồn"),
    CASE("Vỏ case"),
    COOLER("Tản nhiệt");

    private final String label;

    BuildSlot(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }

    public boolean allowMany() {
        return this == RAM || this == STORAGE;
    }

    public boolean isRequired() {
        return this == CPU || this == MAINBOARD || this == RAM || this == STORAGE || this == PSU;
    }

    public static BuildSlot fromText(String text) {
        if (text == null) {
            return null;
        }
        for (BuildSlot slot : values()) {
            if (slot.name().equalsIgnoreCase(text.trim())) {
                return slot;
            }
        }
        return null;
    }
}
