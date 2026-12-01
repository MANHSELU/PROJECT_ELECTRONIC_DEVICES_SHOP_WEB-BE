package Services.pcbuild;

import DTO.PcBuildCheckResultDTO;
import DTO.PcBuildIssueDTO;
import Model.BuildSlot;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Component
public class PcBuildChecker {
    public static final String ERROR = "ERROR";
    public static final String WARNING = "WARNING";
    public static final String ATTR_SOCKET = "Socket";
    public static final String ATTR_RAM_TYPE = "Loại RAM";
    public static final String ATTR_TDP = "TDP (W)";
    public static final String ATTR_PSU_WATT = "Công suất (W)";
    public static final String ATTR_FORM_FACTOR = "Chuẩn mainboard";
    public static final String ATTR_CASE_SUPPORT = "Hỗ trợ mainboard";
    public static final String ATTR_RAM_SLOTS = "Số khe RAM";
    private static final int BASE_WATT = 80;

    public PcBuildCheckResultDTO check(List<PcPartInfo> parts) {
        List<PcBuildIssueDTO> issues = new ArrayList<>();
        PcPartInfo cpu = findFirst(parts, BuildSlot.CPU);
        PcPartInfo mainboard = findFirst(parts, BuildSlot.MAINBOARD);
        checkMissingSlots(parts, issues);
        checkSingleSlots(parts, issues);
        checkUnknownParts(parts, issues);
        checkCpuSocket(cpu, mainboard, issues);
        checkRamType(parts, mainboard, issues);
        checkRamSlots(parts, mainboard, issues);
        checkCooler(cpu, findFirst(parts, BuildSlot.COOLER), issues);
        checkCase(findFirst(parts, BuildSlot.CASE), mainboard, issues);
        int estimatedWatt = estimateWatt(parts, issues);
        int recommendedWatt = recommendWatt(estimatedWatt);
        checkPsu(findFirst(parts, BuildSlot.PSU), recommendedWatt, issues);
        checkStock(parts, issues);

        PcBuildCheckResultDTO result = new PcBuildCheckResultDTO();
        result.setEstimatedWatt(estimatedWatt);
        result.setRecommendedWatt(recommendedWatt);
        result.setTotal(calculateTotal(parts));
        result.setIssues(issues);
        return result;
    }

    public int recommendWatt(int estimatedWatt) {
        int needed = estimatedWatt * 13;
        int steps = needed / 500;
        if (needed % 500 != 0) {
            steps = steps + 1;
        }
        return steps * 50;
    }

    private BigDecimal calculateTotal(List<PcPartInfo> parts) {
        BigDecimal total = BigDecimal.ZERO;
        for (PcPartInfo part : parts) {
            BigDecimal lineTotal = part.getPrice().multiply(BigDecimal.valueOf(part.getQuantity()));
            total = total.add(lineTotal);
        }
        return total;
    }

    private void checkMissingSlots(List<PcPartInfo> parts, List<PcBuildIssueDTO> issues) {
        for (BuildSlot slot : BuildSlot.values()) {
            if (slot.isRequired() && findFirst(parts, slot) == null) {
                addIssue(issues, WARNING, "Chưa chọn " + slot.getLabel(), slot, null);
            }
        }
    }

    private void checkSingleSlots(List<PcPartInfo> parts, List<PcBuildIssueDTO> issues) {
        for (BuildSlot slot : BuildSlot.values()) {
            if (slot.allowMany()) {
                continue;
            }
            int count = 0;
            for (PcPartInfo part : parts) {
                if (part.getSlot() == slot) {
                    count = count + part.getQuantity();
                }
            }
            if (count > 1) {
                addIssue(issues, ERROR, "Chỉ được chọn một " + slot.getLabel(), slot, null);
            }
        }
    }

    private void checkUnknownParts(List<PcPartInfo> parts, List<PcBuildIssueDTO> issues) {
        for (PcPartInfo part : parts) {
            if (part.getSlot() == null) {
                addIssue(issues, WARNING, part.getName() + " không thuộc nhóm linh kiện Build PC nào", null, null);
            }
        }
    }

    private void checkCpuSocket(PcPartInfo cpu, PcPartInfo mainboard, List<PcBuildIssueDTO> issues) {
        if (cpu == null || mainboard == null) {
            return;
        }
        String cpuSocket = readAttribute(cpu, ATTR_SOCKET, issues);
        String boardSocket = readAttribute(mainboard, ATTR_SOCKET, issues);
        if (cpuSocket == null || boardSocket == null) {
            return;
        }
        if (!hasCommonValue(splitList(cpuSocket), splitList(boardSocket))) {
            String message = "Socket CPU (" + cpuSocket + ") không khớp với socket mainboard (" + boardSocket + ")";
            addIssue(issues, ERROR, message, BuildSlot.CPU, BuildSlot.MAINBOARD);
        }
    }

    private void checkRamType(List<PcPartInfo> parts, PcPartInfo mainboard, List<PcBuildIssueDTO> issues) {
        if (mainboard == null) {
            return;
        }
        for (PcPartInfo part : parts) {
            if (part.getSlot() != BuildSlot.RAM) {
                continue;
            }
            String boardTypes = readAttribute(mainboard, ATTR_RAM_TYPE, issues);
            String ramType = readAttribute(part, ATTR_RAM_TYPE, issues);
            if (boardTypes == null || ramType == null) {
                continue;
            }
            if (!hasCommonValue(splitList(ramType), splitList(boardTypes))) {
                String message = "RAM " + part.getName() + " là " + ramType + " nhưng mainboard chỉ hỗ trợ " + boardTypes;
                addIssue(issues, ERROR, message, BuildSlot.RAM, BuildSlot.MAINBOARD);
            }
        }
    }

    private void checkRamSlots(List<PcPartInfo> parts, PcPartInfo mainboard, List<PcBuildIssueDTO> issues) {
        int ramSticks = 0;
        for (PcPartInfo part : parts) {
            if (part.getSlot() == BuildSlot.RAM) {
                ramSticks = ramSticks + part.getQuantity();
            }
        }
        if (mainboard == null || ramSticks == 0) {
            return;
        }
        String slotText = readAttribute(mainboard, ATTR_RAM_SLOTS, issues);
        if (slotText == null) {
            return;
        }
        int ramSlots = parseNumber(slotText);
        if (ramSlots < 0) {
            addMissingAttribute(mainboard, ATTR_RAM_SLOTS, issues);
            return;
        }
        if (ramSticks > ramSlots) {
            String message = "Số thanh RAM (" + ramSticks + ") nhiều hơn số khe RAM của mainboard (" + ramSlots + ")";
            addIssue(issues, ERROR, message, BuildSlot.RAM, BuildSlot.MAINBOARD);
        }
    }

    private void checkCooler(PcPartInfo cpu, PcPartInfo cooler, List<PcBuildIssueDTO> issues) {
        if (cpu == null || cooler == null) {
            return;
        }
        String cpuSocket = readAttribute(cpu, ATTR_SOCKET, issues);
        String coolerSockets = readAttribute(cooler, ATTR_SOCKET, issues);
        if (cpuSocket == null || coolerSockets == null) {
            return;
        }
        if (!hasCommonValue(splitList(cpuSocket), splitList(coolerSockets))) {
            String message = "Tản nhiệt " + cooler.getName() + " không ghi hỗ trợ socket " + cpuSocket;
            addIssue(issues, WARNING, message, BuildSlot.COOLER, BuildSlot.CPU);
        }
    }

    private void checkCase(PcPartInfo pcCase, PcPartInfo mainboard, List<PcBuildIssueDTO> issues) {
        if (pcCase == null || mainboard == null) {
            return;
        }
        String formFactor = readAttribute(mainboard, ATTR_FORM_FACTOR, issues);
        String caseSupport = readAttribute(pcCase, ATTR_CASE_SUPPORT, issues);
        if (formFactor == null || caseSupport == null) {
            return;
        }
        if (!hasCommonValue(splitList(formFactor), splitList(caseSupport))) {
            String message = "Vỏ case " + pcCase.getName() + " không hỗ trợ mainboard chuẩn " + formFactor;
            addIssue(issues, ERROR, message, BuildSlot.CASE, BuildSlot.MAINBOARD);
        }
    }

    private int estimateWatt(List<PcPartInfo> parts, List<PcBuildIssueDTO> issues) {
        int watt = BASE_WATT;
        for (PcPartInfo part : parts) {
            if (part.getSlot() != BuildSlot.CPU && part.getSlot() != BuildSlot.VGA) {
                continue;
            }
            int tdp = parseNumber(part.getAttribute(ATTR_TDP));
            if (tdp < 0) {
                addMissingAttribute(part, ATTR_TDP, issues);
                continue;
            }
            watt = watt + tdp * part.getQuantity();
        }
        return watt;
    }

    private void checkPsu(PcPartInfo psu, int recommendedWatt, List<PcBuildIssueDTO> issues) {
        if (psu == null) {
            return;
        }
        int psuWatt = parseNumber(psu.getAttribute(ATTR_PSU_WATT));
        if (psuWatt < 0) {
            addMissingAttribute(psu, ATTR_PSU_WATT, issues);
            return;
        }
        if (psuWatt < recommendedWatt) {
            String message = "Nguồn " + psuWatt + "W thấp hơn công suất khuyến nghị " + recommendedWatt + "W";
            addIssue(issues, ERROR, message, BuildSlot.PSU, null);
        }
    }

    private void checkStock(List<PcPartInfo> parts, List<PcBuildIssueDTO> issues) {
        for (PcPartInfo part : parts) {
            if (part.getQuantity() > part.getStock()) {
                String message = part.getName() + ": Thiếu hàng, sẽ đặt NCC";
                addIssue(issues, WARNING, message, part.getSlot(), null);
            }
        }
    }

    private PcPartInfo findFirst(List<PcPartInfo> parts, BuildSlot slot) {
        for (PcPartInfo part : parts) {
            if (part.getSlot() == slot) {
                return part;
            }
        }
        return null;
    }

    private String readAttribute(PcPartInfo part, String attributeName, List<PcBuildIssueDTO> issues) {
        String value = part.getAttribute(attributeName);
        if (value == null) {
            addMissingAttribute(part, attributeName, issues);
        }
        return value;
    }

    private void addMissingAttribute(PcPartInfo part, String attributeName, List<PcBuildIssueDTO> issues) {
        String message = "Thiếu thông số \"" + attributeName + "\" của " + part.getName() + " nên không kiểm tra được";
        for (PcBuildIssueDTO issue : issues) {
            if (issue.getMessage().equals(message)) {
                return;
            }
        }
        addIssue(issues, WARNING, message, part.getSlot(), null);
    }

    private void addIssue(List<PcBuildIssueDTO> issues, String level, String message, BuildSlot first, BuildSlot second) {
        PcBuildIssueDTO issue = new PcBuildIssueDTO();
        issue.setLevel(level);
        issue.setMessage(message);
        if (first != null) {
            issue.getSlots().add(first.name());
        }
        if (second != null) {
            issue.getSlots().add(second.name());
        }
        issues.add(issue);
    }

    private List<String> splitList(String text) {
        List<String> values = new ArrayList<>();
        String[] pieces = text.split(",");
        for (String piece : pieces) {
            String value = piece.trim();
            if (!value.isEmpty()) {
                values.add(value);
            }
        }
        return values;
    }

    private boolean hasCommonValue(List<String> first, List<String> second) {
        for (String a : first) {
            for (String b : second) {
                if (a.equalsIgnoreCase(b)) {
                    return true;
                }
            }
        }
        return false;
    }

    private int parseNumber(String text) {
        if (text == null) {
            return -1;
        }
        String digits = "";
        for (int i = 0; i < text.length(); i++) {
            char letter = text.charAt(i);
            if (Character.isDigit(letter)) {
                digits = digits + letter;
            } else if (!digits.isEmpty()) {
                break;
            }
        }
        if (digits.isEmpty() || digits.length() > 6) {
            return -1;
        }
        return Integer.parseInt(digits);
    }
}
