package Api;

import Model.Category;
import Model.Products;
import Model.Users;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PcBuilderApiTest extends ApiTestBase {

    private final ObjectMapper objectMapper = new ObjectMapper();

    private Users admin;
    private Users sale;
    private Users otherSale;
    private Users tech;
    private Products intelCpu;
    private Products amdCpu;
    private Products intelBoardDdr4;
    private Products amdBoardDdr5;
    private Products ramDdr4;
    private Products ramDdr5;
    private Products vga;
    private Products ssd;
    private Products psu550;
    private Products psu850;
    private Products caseMatx;
    private Products amdCooler;

    @BeforeEach
    void setUpData() {
        admin = createAdmin("admin@test.com");
        sale = createUser("sale@test.com", Users.Role.SALE);
        otherSale = createUser("sale2@test.com", Users.Role.SALE);
        tech = createUser("tech@test.com", Users.Role.TECHNICIAN);

        Category cpuCategory = createSlotCategory("CPU", "CPU");
        Category boardCategory = createSlotCategory("Mainboard", "MAINBOARD");
        Category ramCategory = createSlotCategory("RAM", "RAM");
        Category vgaCategory = createSlotCategory("VGA", "VGA");
        Category storageCategory = createSlotCategory("SSD", "STORAGE");
        Category psuCategory = createSlotCategory("Nguon", "PSU");
        Category caseCategory = createSlotCategory("Case", "CASE");
        Category coolerCategory = createSlotCategory("Tan nhiet", "COOLER");

        intelCpu = createProduct("Intel i5", "T-CPU-I5", cpuCategory, "3000000", 10);
        addAttribute(intelCpu, "Socket", "LGA1700");
        addAttribute(intelCpu, "TDP (W)", "125");
        amdCpu = createProduct("Ryzen 5", "T-CPU-R5", cpuCategory, "4000000", 10);
        addAttribute(amdCpu, "Socket", "AM5");
        addAttribute(amdCpu, "TDP (W)", "65");

        intelBoardDdr4 = createProduct("B760M D4", "T-MB-B760", boardCategory, "2500000", 5);
        addAttribute(intelBoardDdr4, "Socket", "LGA1700");
        addAttribute(intelBoardDdr4, "Loại RAM", "DDR4");
        addAttribute(intelBoardDdr4, "Chuẩn mainboard", "ATX");
        addAttribute(intelBoardDdr4, "Số khe RAM", "2");
        amdBoardDdr5 = createProduct("B650M", "T-MB-B650", boardCategory, "4000000", 5);
        addAttribute(amdBoardDdr5, "Socket", "AM5");
        addAttribute(amdBoardDdr5, "Loại RAM", "DDR5");
        addAttribute(amdBoardDdr5, "Chuẩn mainboard", "mATX");
        addAttribute(amdBoardDdr5, "Số khe RAM", "4");

        ramDdr4 = createProduct("RAM DDR4 8GB", "T-RAM-D4", ramCategory, "500000", 10);
        addAttribute(ramDdr4, "Loại RAM", "DDR4");
        ramDdr5 = createProduct("RAM DDR5 16GB", "T-RAM-D5", ramCategory, "1500000", 10);
        addAttribute(ramDdr5, "Loại RAM", "DDR5");

        vga = createProduct("RTX 4070", "T-VGA-4070", vgaCategory, "15000000", 2);
        addAttribute(vga, "TDP (W)", "200");
        ssd = createProduct("SSD 1TB", "T-SSD-1TB", storageCategory, "2000000", 10);
        psu550 = createProduct("PSU 550W", "T-PSU-550", psuCategory, "1000000", 10);
        addAttribute(psu550, "Công suất (W)", "550");
        psu850 = createProduct("PSU 850W", "T-PSU-850", psuCategory, "2500000", 10);
        addAttribute(psu850, "Công suất (W)", "850");
        caseMatx = createProduct("Case mATX", "T-CASE-M", caseCategory, "700000", 10);
        addAttribute(caseMatx, "Hỗ trợ mainboard", "mATX, ITX");
        amdCooler = createProduct("Wraith", "T-COOL-W", coolerCategory, "200000", 10);
        addAttribute(amdCooler, "Socket", "AM4, AM5");
    }

    private Category createSlotCategory(String name, String slot) {
        Category category = createCategory(name, null);
        category.setBuildSlot(slot);
        return categoryRepository.save(category);
    }

    private String item(Products product, int quantity) {
        return "{\"productId\":" + product.getProduct_id() + ",\"quantity\":" + quantity + "}";
    }

    private JsonNode check(Users user, String... items) throws Exception {
        String json = "{\"items\":[" + String.join(",", items) + "]}";
        MvcResult result = post("/api/admin/pc-builder/check", user, json)
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private boolean hasIssue(JsonNode body, String level, String text) {
        JsonNode issues = body.get("issues");
        for (int i = 0; i < issues.size(); i++) {
            JsonNode issue = issues.get(i);
            if (issue.get("level").asText().equals(level) && issue.get("message").asText().contains(text)) {
                return true;
            }
        }
        return false;
    }

    private String buildJson(String name, boolean template, String... items) {
        return "{\"name\":\"" + name + "\",\"note\":\"Ghi chu\",\"template\":" + template
                + ",\"items\":[" + String.join(",", items) + "]}";
    }

    private int createBuild(Users user, String name, boolean template) throws Exception {
        MvcResult result = post("/api/admin/pc-builds", user, buildJson(name, template, item(amdCpu, 1), item(ramDdr5, 2)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asInt();
    }

    @Test
    void socketMismatchIsError() throws Exception {
        JsonNode body = check(sale, item(intelCpu, 1), item(amdBoardDdr5, 1));
        assertTrue(hasIssue(body, "ERROR", "Socket CPU (LGA1700) không khớp"));
    }

    @Test
    void matchingSocketHasNoSocketError() throws Exception {
        JsonNode body = check(sale, item(amdCpu, 1), item(amdBoardDdr5, 1));
        assertFalse(hasIssue(body, "ERROR", "Socket CPU"));
    }

    @Test
    void ramTypeNotSupportedIsError() throws Exception {
        JsonNode body = check(sale, item(amdBoardDdr5, 1), item(ramDdr4, 1));
        assertTrue(hasIssue(body, "ERROR", "nhưng mainboard chỉ hỗ trợ DDR5"));
    }

    @Test
    void tooManyRamSticksIsError() throws Exception {
        JsonNode body = check(sale, item(intelBoardDdr4, 1), item(ramDdr4, 3));
        assertTrue(hasIssue(body, "ERROR", "Số thanh RAM (3) nhiều hơn số khe RAM"));
    }

    @Test
    void psuWattMath() throws Exception {
        JsonNode body = check(sale, item(intelCpu, 1), item(vga, 1), item(psu550, 1));
        assertEquals(405, body.get("estimatedWatt").asInt());
        assertEquals(550, body.get("recommendedWatt").asInt());
        assertFalse(hasIssue(body, "ERROR", "Nguồn"));

        JsonNode noVga = check(sale, item(amdCpu, 1));
        assertEquals(145, noVga.get("estimatedWatt").asInt());
        assertEquals(200, noVga.get("recommendedWatt").asInt());
    }

    @Test
    void weakPsuIsError() throws Exception {
        JsonNode body = check(sale, item(intelCpu, 1), item(vga, 2), item(psu550, 1));
        assertEquals(605, body.get("estimatedWatt").asInt());
        assertEquals(800, body.get("recommendedWatt").asInt());
        assertTrue(hasIssue(body, "ERROR", "Nguồn 550W thấp hơn công suất khuyến nghị 800W"));
        assertTrue(hasIssue(body, "ERROR", "Chỉ được chọn một Card màn hình"));
    }

    @Test
    void caseFormFactorIsError() throws Exception {
        JsonNode body = check(sale, item(intelBoardDdr4, 1), item(caseMatx, 1));
        assertTrue(hasIssue(body, "ERROR", "không hỗ trợ mainboard chuẩn ATX"));

        JsonNode ok = check(sale, item(amdBoardDdr5, 1), item(caseMatx, 1));
        assertFalse(hasIssue(ok, "ERROR", "không hỗ trợ mainboard"));
    }

    @Test
    void coolerSocketIsWarning() throws Exception {
        JsonNode body = check(sale, item(intelCpu, 1), item(amdCooler, 1));
        assertTrue(hasIssue(body, "WARNING", "không ghi hỗ trợ socket LGA1700"));
    }

    @Test
    void missingSlotsAndAttributesAndStockAreWarnings() throws Exception {
        JsonNode empty = check(sale);
        assertTrue(hasIssue(empty, "WARNING", "Chưa chọn CPU"));
        assertTrue(hasIssue(empty, "WARNING", "Chưa chọn Mainboard"));
        assertTrue(hasIssue(empty, "WARNING", "Chưa chọn RAM"));
        assertTrue(hasIssue(empty, "WARNING", "Chưa chọn Ổ cứng"));
        assertTrue(hasIssue(empty, "WARNING", "Chưa chọn Nguồn"));
        assertFalse(hasIssue(empty, "WARNING", "Chưa chọn Card màn hình"));

        JsonNode body = check(sale, item(amdBoardDdr5, 1), item(ssd, 1), item(vga, 1), item(caseMatx, 1));
        assertFalse(hasIssue(body, "WARNING", "Chưa chọn Mainboard"));
        assertEquals("21700000.00", body.get("total").decimalValue().setScale(2).toPlainString());

        Products noSocketCpu = createProduct("CPU no spec", "T-CPU-X", intelCpu.getCategory(), "1000000", 0);
        JsonNode missing = check(sale, item(noSocketCpu, 1), item(amdBoardDdr5, 1));
        assertTrue(hasIssue(missing, "WARNING", "Thiếu thông số \"Socket\" của CPU no spec nên không kiểm tra được"));
        assertTrue(hasIssue(missing, "WARNING", "CPU no spec: Thiếu hàng, sẽ đặt NCC"));
    }

    @Test
    void invalidItemIsBadRequest() throws Exception {
        post("/api/admin/pc-builder/check", sale, "{\"items\":[{\"productId\":9999,\"quantity\":1}]}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(27001));
    }

    @Test
    void slotsListCategoryIds() throws Exception {
        get("/api/admin/pc-builder/slots", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(8))
                .andExpect(jsonPath("$[0].slot").value("CPU"))
                .andExpect(jsonPath("$[0].categoryIds.length()").value(1));
    }

    @Test
    void partsEndpointMarksCompatibleFirst() throws Exception {
        String url = "/api/admin/pc-builder/parts?slot=CPU&selected=" + amdBoardDdr5.getProduct_id();
        MvcResult result = get(url, sale).andExpect(status().isOk()).andReturn();
        JsonNode parts = objectMapper.readTree(result.getResponse().getContentAsString());
        assertEquals(2, parts.size());
        assertEquals("Ryzen 5", parts.get(0).get("name").asText());
        assertTrue(parts.get(0).get("compatible").asBoolean());
        assertEquals("Intel i5", parts.get(1).get("name").asText());
        assertFalse(parts.get(1).get("compatible").asBoolean());
        assertTrue(parts.get(1).get("reason").asText().contains("Socket CPU"));
        assertEquals("AM5", parts.get(0).get("attributes").get("Socket").asText());
    }

    @Test
    void partsEndpointFiltersKeywordAndInactive() throws Exception {
        intelCpu.setIs_active(false);
        productRepository.save(intelCpu);
        get("/api/admin/pc-builder/parts?slot=CPU", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
        get("/api/admin/pc-builder/parts?slot=RAM&keyword=ddr5", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].sku").value("T-RAM-D5"));
        get("/api/admin/pc-builder/parts?slot=ABC", sale)
                .andExpect(status().isBadRequest());
    }

    @Test
    void savedBuildOwnership() throws Exception {
        int ownId = createBuild(sale, "Cau hinh cua sale", false);
        int templateId = createBuild(otherSale, "Cau hinh mau", true);
        int otherPrivateId = createBuild(otherSale, "Cau hinh rieng sale 2", false);

        get("/api/admin/pc-builds", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
        get("/api/admin/pc-builds", otherSale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
        get("/api/admin/pc-builds", admin).andExpect(status().isForbidden());
        get("/api/admin/pc-builds/" + templateId, sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.template").value(true))
                .andExpect(jsonPath("$.canEdit").value(true));

        get("/api/admin/pc-builds/" + ownId, sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lines.length()").value(2))
                .andExpect(jsonPath("$.lines[1].quantity").value(2))
                .andExpect(jsonPath("$.lines[1].slot").value("RAM"))
                .andExpect(jsonPath("$.canEdit").value(true));
        get("/api/admin/pc-builds/" + ownId, otherSale).andExpect(status().isForbidden());
        get("/api/admin/pc-builds/" + otherPrivateId, sale).andExpect(status().isForbidden());
        get("/api/admin/pc-builds/" + templateId, otherSale).andExpect(status().isOk());

        String updateJson = buildJson("Da sua", false, item(intelCpu, 1));
        mockMvc.perform(MockMvcRequestBuilders.put("/api/admin/pc-builds/" + ownId)
                        .cookie(tokenFor(otherSale))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateJson))
                .andExpect(status().isForbidden());
        mockMvc.perform(MockMvcRequestBuilders.put("/api/admin/pc-builds/" + otherPrivateId)
                        .cookie(tokenFor(sale))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateJson))
                .andExpect(status().isForbidden());
        mockMvc.perform(MockMvcRequestBuilders.put("/api/admin/pc-builds/" + templateId)
                        .cookie(tokenFor(sale))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(buildJson("Mau da sua", true, item(intelCpu, 1))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Mau da sua"));
        mockMvc.perform(MockMvcRequestBuilders.put("/api/admin/pc-builds/" + ownId)
                        .cookie(tokenFor(sale))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Da sua"))
                .andExpect(jsonPath("$.lines.length()").value(1));
        mockMvc.perform(MockMvcRequestBuilders.put("/api/admin/pc-builds/" + ownId)
                        .cookie(tokenFor(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateJson))
                .andExpect(status().isForbidden());

        delete("/api/admin/pc-builds/" + otherPrivateId, sale).andExpect(status().isForbidden());
        delete("/api/admin/pc-builds/" + templateId, admin).andExpect(status().isForbidden());
        delete("/api/admin/pc-builds/" + ownId, otherSale).andExpect(status().isForbidden());
        delete("/api/admin/pc-builds/" + ownId, sale).andExpect(status().isOk());
        get("/api/admin/pc-builds/" + ownId, sale).andExpect(status().isNotFound());
        delete("/api/admin/pc-builds/" + templateId, sale).andExpect(status().isOk());
    }

    @Test
    void saleCanSaveTemplate() throws Exception {
        post("/api/admin/pc-builds", sale, buildJson("Mau", true, item(amdCpu, 1)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.template").value(true));
        post("/api/admin/pc-builds", admin, buildJson("Mau", true, item(amdCpu, 1)))
                .andExpect(status().isForbidden());
        post("/api/admin/pc-builds", sale, buildJson("", false, item(amdCpu, 1)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void technicianAndMemberAreForbidden() throws Exception {
        Users member = createMember("member@test.com");
        get("/api/admin/pc-builder/slots", tech).andExpect(status().isForbidden());
        get("/api/admin/pc-builder/parts?slot=CPU", tech).andExpect(status().isForbidden());
        post("/api/admin/pc-builder/check", tech, "{\"items\":[]}").andExpect(status().isForbidden());
        get("/api/admin/pc-builds", tech).andExpect(status().isForbidden());
        post("/api/admin/pc-builds", tech, buildJson("X", false, item(amdCpu, 1))).andExpect(status().isForbidden());
        get("/api/admin/pc-builder/slots", member).andExpect(status().isForbidden());
        get("/api/admin/pc-builds", member).andExpect(status().isForbidden());
    }

    @Test
    void adminCanSetCategorySlot() throws Exception {
        Category category = createCategory("Phu kien", null);
        patch("/api/admin/categories/" + category.getCategory_id(), admin, "{\"buildSlot\":\"VGA\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.buildSlot").value("VGA"));
        patch("/api/admin/categories/" + category.getCategory_id(), admin, "{\"buildSlot\":\"\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.buildSlot").doesNotExist());
        patch("/api/admin/categories/" + category.getCategory_id(), admin, "{\"buildSlot\":\"GPU\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(27006));
    }
}
