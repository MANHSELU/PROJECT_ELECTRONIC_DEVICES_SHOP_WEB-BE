package Interface;

import DTO.BankInfoDTO;
import DTO.PublicSettingsDTO;
import DTO.SettingsDTO;

import java.math.BigDecimal;

public interface SettingsService {
    BigDecimal getShippingFee();

    BigDecimal getFreeShipThreshold();

    int getLowStockThreshold();

    BankInfoDTO getBank();

    SettingsDTO getAdminSettings();

    SettingsDTO updateSettings(SettingsDTO request);

    PublicSettingsDTO getPublicSettings();
}
