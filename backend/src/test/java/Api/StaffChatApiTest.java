package Api;

import Model.Users;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class StaffChatApiTest extends ApiTestBase {

    private final ObjectMapper objectMapper = new ObjectMapper();

    private Users admin;
    private Users sale;
    private Users tech;
    private Users outsider;
    private Users member;

    @BeforeEach
    void setUpData() {
        admin = createAdmin("admin@test.com");
        sale = createUser("sale@test.com", Users.Role.SALE);
        tech = createUser("tech@test.com", Users.Role.TECHNICIAN);
        outsider = createUser("sale2@test.com", Users.Role.SALE);
        member = createMember("member@test.com");
    }

    private JsonNode readJson(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private int openDirect(Users from, Users to) throws Exception {
        ResultActions result = post("/api/admin/chat/direct", from, "{\"userId\":" + to.getUser_id() + "}");
        result.andExpect(status().isOk());
        return readJson(result).get("id").asInt();
    }

    private int createGroup(Users owner, String name, Users... others) throws Exception {
        String ids = "";
        for (int i = 0; i < others.length; i++) {
            if (i > 0) {
                ids = ids + ",";
            }
            ids = ids + others[i].getUser_id();
        }
        ResultActions result = post("/api/admin/chat/groups", owner, "{\"name\":\"" + name + "\",\"memberIds\":[" + ids + "]}");
        result.andExpect(status().isCreated());
        return readJson(result).get("id").asInt();
    }

    private void say(Users user, int roomId, String text) throws Exception {
        post("/api/admin/chat/rooms/" + roomId + "/messages", user, "{\"content\":\"" + text + "\"}").andExpect(status().isCreated());
    }

    @Test
    void directChatReusesTheSameRoomFromBothSides() throws Exception {
        int first = openDirect(sale, tech);
        int second = openDirect(tech, sale);
        int third = openDirect(sale, tech);

        assertEquals(first, second);
        assertEquals(first, third);
        get("/api/admin/chat/rooms", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("User tech@test.com"))
                .andExpect(jsonPath("$[0].type").value("DIRECT"));
        get("/api/admin/chat/rooms", tech)
                .andExpect(jsonPath("$[0].name").value("User sale@test.com"));
    }

    @Test
    void onlyActiveStaffCanBeChatted() throws Exception {
        post("/api/admin/chat/direct", sale, "{\"userId\":" + member.getUser_id() + "}").andExpect(status().isBadRequest());
        post("/api/admin/chat/direct", sale, "{\"userId\":" + sale.getUser_id() + "}").andExpect(status().isBadRequest());
        post("/api/admin/chat/direct", sale, "{\"userId\":99999}").andExpect(status().isBadRequest());
        outsider.setStatus(Users.Status.BANNED);
        userRepository.save(outsider);
        post("/api/admin/chat/direct", sale, "{\"userId\":" + outsider.getUser_id() + "}").andExpect(status().isBadRequest());
        get("/api/admin/chat/staff", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void customerCannotUseChat() throws Exception {
        get("/api/admin/chat/rooms", member).andExpect(status().isForbidden());
        get("/api/admin/chat/staff", member).andExpect(status().isForbidden());
        get("/api/admin/chat/unread-count", member).andExpect(status().isForbidden());
    }

    @Test
    void outsiderCannotReadOrSend() throws Exception {
        int roomId = openDirect(sale, tech);
        say(sale, roomId, "Xin chao");

        get("/api/admin/chat/rooms/" + roomId + "/messages", outsider).andExpect(status().isForbidden());
        post("/api/admin/chat/rooms/" + roomId + "/messages", outsider, "{\"content\":\"chen ngang\"}").andExpect(status().isForbidden());
        get("/api/admin/chat/rooms/99999/messages", sale).andExpect(status().isNotFound());
    }

    @Test
    void unreadCountDropsAfterOpeningAndIgnoresMyOwnMessages() throws Exception {
        int roomId = openDirect(sale, tech);
        say(sale, roomId, "Lap may don 12 nhe");
        say(sale, roomId, "Gap giup minh");

        get("/api/admin/chat/unread-count", sale).andExpect(jsonPath("$.count").value(0));
        get("/api/admin/chat/unread-count", tech).andExpect(jsonPath("$.count").value(2));
        get("/api/admin/chat/rooms", tech).andExpect(jsonPath("$[0].unreadCount").value(2))
                .andExpect(jsonPath("$[0].lastMessage").value("Gap giup minh"));

        JsonNode messages = readJson(get("/api/admin/chat/rooms/" + roomId + "/messages", tech).andExpect(status().isOk()));
        assertEquals(2, messages.size());
        assertEquals("Lap may don 12 nhe", messages.get(0).get("content").asText());
        assertFalse(messages.get(0).get("fromMe").asBoolean());
        assertEquals("User sale@test.com", messages.get(0).get("senderName").asText());

        get("/api/admin/chat/unread-count", tech).andExpect(jsonPath("$.count").value(0));
        say(tech, roomId, "Da nhan");
        get("/api/admin/chat/unread-count", tech).andExpect(jsonPath("$.count").value(0));
        get("/api/admin/chat/unread-count", sale).andExpect(jsonPath("$.count").value(1));
    }

    @Test
    void messageLengthIsChecked() throws Exception {
        int roomId = openDirect(sale, tech);

        post("/api/admin/chat/rooms/" + roomId + "/messages", sale, "{\"content\":\"   \"}").andExpect(status().isBadRequest());
        post("/api/admin/chat/rooms/" + roomId + "/messages", sale, "{\"content\":\"" + "x".repeat(1001) + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(32004));
        post("/api/admin/chat/rooms/" + roomId + "/messages", sale, "{\"content\":\"" + "x".repeat(1000) + "\"}")
                .andExpect(status().isCreated());
    }

    @Test
    void groupNeedsNameAndOtherActiveStaff() throws Exception {
        String bad = "{\"name\":\"%s\",\"memberIds\":[%s]}";
        post("/api/admin/chat/groups", sale, String.format(bad, "A", tech.getUser_id())).andExpect(status().isBadRequest());
        post("/api/admin/chat/groups", sale, String.format(bad, "Nhom ban hang", "")).andExpect(status().isBadRequest());
        post("/api/admin/chat/groups", sale, String.format(bad, "Nhom ban hang", sale.getUser_id())).andExpect(status().isBadRequest());
        post("/api/admin/chat/groups", sale, String.format(bad, "Nhom ban hang", member.getUser_id())).andExpect(status().isBadRequest());

        int roomId = createGroup(sale, "Nhom ban hang", tech, admin, tech);
        get("/api/admin/chat/rooms", admin)
                .andExpect(jsonPath("$[0].name").value("Nhom ban hang"))
                .andExpect(jsonPath("$[0].type").value("GROUP"))
                .andExpect(jsonPath("$[0].members.length()").value(3))
                .andExpect(jsonPath("$[0].canManage").value(false));
        get("/api/admin/chat/rooms", sale).andExpect(jsonPath("$[0].canManage").value(true));
        say(admin, roomId, "Chao ca nhom");
        JsonNode seenByTech = readJson(get("/api/admin/chat/rooms/" + roomId + "/messages", tech));
        assertTrue(seenByTech.get(0).get("senderName").asText().contains("admin@test.com"));
    }

    @Test
    void onlyTheCreatorManagesMembers() throws Exception {
        int roomId = createGroup(sale, "Nhom lap rap", tech);
        String url = "/api/admin/chat/rooms/" + roomId + "/members";

        post(url, tech, "{\"userIds\":[" + admin.getUser_id() + "]}").andExpect(status().isForbidden());
        post(url, sale, "{\"userIds\":[" + member.getUser_id() + "]}").andExpect(status().isBadRequest());
        post(url, sale, "{\"userIds\":[" + admin.getUser_id() + "]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.members.length()").value(3));
        get("/api/admin/chat/rooms/" + roomId + "/messages", admin).andExpect(status().isOk());

        delete(url + "/" + admin.getUser_id(), tech).andExpect(status().isForbidden());
        delete(url + "/" + sale.getUser_id(), sale).andExpect(status().isBadRequest());
        delete(url + "/" + admin.getUser_id(), sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.members.length()").value(2));
        get("/api/admin/chat/rooms/" + roomId + "/messages", admin).andExpect(status().isForbidden());
    }

    @Test
    void membersCanLeaveButNotTheCreatorOrADirectChat() throws Exception {
        int roomId = createGroup(sale, "Nhom lap rap", tech, admin);

        post("/api/admin/chat/rooms/" + roomId + "/leave", sale, null).andExpect(status().isBadRequest());
        post("/api/admin/chat/rooms/" + roomId + "/leave", tech, null).andExpect(status().isNoContent());
        get("/api/admin/chat/rooms/" + roomId + "/messages", tech).andExpect(status().isForbidden());
        get("/api/admin/chat/rooms", tech).andExpect(jsonPath("$.length()").value(0));

        int directId = openDirect(sale, admin);
        post("/api/admin/chat/rooms/" + directId + "/leave", sale, null).andExpect(status().isBadRequest());
        post("/api/admin/chat/rooms/" + directId + "/members", sale, "{\"userIds\":[" + tech.getUser_id() + "]}")
                .andExpect(status().isBadRequest());
    }
}
