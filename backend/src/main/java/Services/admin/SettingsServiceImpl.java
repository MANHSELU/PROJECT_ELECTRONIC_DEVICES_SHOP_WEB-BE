package Services.admin;

import Util.InputRules;
import DTO.BankInfoDTO;
import DTO.PublicSettingsDTO;
import DTO.SettingsDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.SettingsService;
import Model.Setting;
import Repository.product.SettingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class SettingsServiceImpl implements SettingsService {
    private static final String SHIPPING_FEE = "shippingFee";
    private static final String FREE_SHIP = "freeShipThreshold";
    private static final String LOW_STOCK = "lowStockThreshold";
    private static final String BANK_NAME = "bankName";
    private static final String BANK_ACCOUNT = "bankAccount";
    private static final String BANK_OWNER = "bankOwner";

    @Autowired
    private SettingRepository settingRepository;

    // Giá trị mặc định lấy từ file cấu hình khi DB chưa có
    @Value("${shop.shipping-fee:30000}")
    private BigDecimal defaultShippingFee;
    @Value("${shop.free-ship-threshold:500000}")
    private BigDecimal defaultFreeShip;
    @Value("${shop.low-stock-threshold:10}")
    private int defaultLowStock;
    @Value("${shop.bank.name:VCB}")
    private String defaultBankName;
    @Value("${shop.bank.account:0123456789}")
    private String defaultBankAccount;
    @Value("${shop.bank.owner:SALE PROJECT}")
    private String defaultBankOwner;

    @Override
    public BigDecimal getShippingFee() {
        return readMoney(SHIPPING_FEE, defaultShippingFee);
    }

    @Override
    public BigDecimal getFreeShipThreshold() {
        return readMoney(FREE_SHIP, defaultFreeShip);
    }

    @Override
    public int getLowStockThreshold() {
        String text = readText(LOW_STOCK, null);
        if (text == null) {
            return defaultLowStock;
        }
        try {
            return Integer.parseInt(text);
        } catch (NumberFormatException e) {
            return defaultLowStock;
        }
    }

    @Override
    public BankInfoDTO getBank() {
        BankInfoDTO bank = new BankInfoDTO();
        bank.setName(readText(BANK_NAME, defaultBankName));
        bank.setAccount(readText(BANK_ACCOUNT, defaultBankAccount));
        bank.setOwner(readText(BANK_OWNER, defaultBankOwner));
        return bank;
    }

    @Override
    public SettingsDTO getAdminSettings() {
        SettingsDTO dto = new SettingsDTO();
        dto.setShippingFee(getShippingFee());
        dto.setFreeShipThreshold(getFreeShipThreshold());
        dto.setLowStockThreshold(getLowStockThreshold());
        dto.setBank(getBank());
        return dto;
    }

    @Override
    @Transactional
    public SettingsDTO updateSettings(SettingsDTO request) {
        if (request == null) {
            throw new AppException(ErrorCode.SETTING_INVALID);
        }
        // Kiểm tra hết trước khi lưu để không lưu dở dang
        checkRequest(request);
        if (request.getShippingFee() != null) {
            save(SHIPPING_FEE, request.getShippingFee().toPlainString());
        }
        if (request.getFreeShipThreshold() != null) {
            save(FREE_SHIP, request.getFreeShipThreshold().toPlainString());
        }
        if (request.getLowStockThreshold() != null) {
            save(LOW_STOCK, String.valueOf(request.getLowStockThreshold()));
        }
        saveBank(request.getBank());
        return getAdminSettings();
    }

    @Override
    public PublicSettingsDTO getPublicSettings() {
        PublicSettingsDTO dto = new PublicSettingsDTO();
        dto.setShippingFee(getShippingFee());
        dto.setFreeShipThreshold(getFreeShipThreshold());
        dto.setLowStockThreshold(getLowStockThreshold());
        return dto;
    }

    // Các số phải >= 0
    private void checkRequest(SettingsDTO request) {
        if (request.getShippingFee() != null && request.getShippingFee().signum() < 0) {
            throw new AppException(ErrorCode.SETTING_INVALID);
        }
        if (request.getFreeShipThreshold() != null && request.getFreeShipThreshold().signum() < 0) {
            throw new AppException(ErrorCode.SETTING_INVALID);
        }
        if (request.getLowStockThreshold() != null && request.getLowStockThreshold() < 0) {
            throw new AppException(ErrorCode.SETTING_INVALID);
        }
        if (request.getShippingFee() != null) {
            InputRules.requireMoney(request.getShippingFee(), "Phí ship");
            if (request.getShippingFee().compareTo(InputRules.MAX_SHIPPING_FEE) > 0) {
                throw new AppException(ErrorCode.INPUT_INVALID, "Phí ship tối đa 10 triệu đồng");
            }
        }
        if (request.getFreeShipThreshold() != null) {
            InputRules.requireMoney(request.getFreeShipThreshold(), "Ngưỡng miễn phí ship");
        }
        if (request.getLowStockThreshold() != null && request.getLowStockThreshold() > 1000) {
            throw new AppException(ErrorCode.INPUT_INVALID, "Ngưỡng sắp hết hàng tối đa 1000");
        }
        checkBank(request.getBank());
    }

    private void checkBank(BankInfoDTO bank) {
        if (bank == null) {
            return;
        }
        InputRules.optionalText(bank.getName(), "Tên ngân hàng", InputRules.MAX_NAME);
        InputRules.optionalText(bank.getOwner(), "Chủ tài khoản", InputRules.MAX_NAME);
        String account = InputRules.optionalText(bank.getAccount(), "Số tài khoản", 30);
        if (account != null && !account.matches("[0-9]+")) {
            throw new AppException(ErrorCode.INPUT_INVALID, "Số tài khoản chỉ gồm chữ số");
        }
    }

    private void saveBank(BankInfoDTO bank) {
        if (bank == null) {
            return;
        }
        if (bank.getName() != null) {
            save(BANK_NAME, bank.getName().trim());
        }
        if (bank.getAccount() != null) {
            save(BANK_ACCOUNT, bank.getAccount().trim());
        }
        if (bank.getOwner() != null) {
            save(BANK_OWNER, bank.getOwner().trim());
        }
    }

    private void save(String key, String value) {
        settingRepository.save(new Setting(key, value));
    }

    // Đọc chuỗi từ DB, không có thì trả về giá trị mặc định
    private String readText(String key, String defaultValue) {
        Setting setting = settingRepository.findById(key).orElse(null);
        if (setting == null || setting.getValue() == null) {
            return defaultValue;
        }
        return setting.getValue();
    }

    private BigDecimal readMoney(String key, BigDecimal defaultValue) {
        String text = readText(key, null);
        if (text == null) {
            return defaultValue;
        }
        try {
            return new BigDecimal(text);
        } catch (NumberFormatException e) {
            return defaultValue;
        }
    }
}
