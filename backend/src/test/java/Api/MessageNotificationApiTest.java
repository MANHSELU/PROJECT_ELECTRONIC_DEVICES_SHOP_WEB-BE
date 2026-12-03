package Api;

import Model.Users;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class MessageNotificationApiTest extends ApiTestBase {

    private Users member;
    private Users other;
    private Users admin;

    @BeforeEach
    void setUpData() {
        member = createMember("member@test.com");
        other = createMember("other@test.com");
        admin = createAdmin("admin@test.com");
    }

    private String contentJson(String content) {
        return "{\"content\":\"" + content + "\"}";
    }

    @Test
    void memberCanSendMessageToShop() throws Exception {
        post("/api/messages", member, contentJson("Xin chao shop"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content").value("Xin chao shop"))
                .andExpect(jsonPath("$.fromMe").value(true));
        get("/api/messages", member).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void emptyOrTooLongMessageIsRejected() throws Exception {
        post("/api/messages", member, contentJson("   ")).andExpect(status().isBadRequest());
        String longText = "a".repeat(1001);
        post("/api/messages", member, contentJson(longText)).andExpect(status().isBadRequest());
    }

    @Test
    void messageFailsWhenShopHasNoAdmin() throws Exception {
        userRepository.delete(admin);
        post("/api/messages", member, contentJson("Hello"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(12001));
    }

    @Test
    void adminSeesConversationAndUnreadCount() throws Exception {
        post("/api/messages", member, contentJson("Can ho tro"));
        get("/api/admin/messages/unread-count", admin).andExpect(jsonPath("$.count").value(1));
        get("/api/admin/conversations", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].userId").value(member.getUser_id()))
                .andExpect(jsonPath("$[0].unreadCount").value(1));
    }

    @Test
    void adminReadingConversationMarksItRead() throws Exception {
        post("/api/messages", member, contentJson("Can ho tro"));
        get("/api/admin/conversations/" + member.getUser_id() + "/messages", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].fromMe").value(false));
        get("/api/admin/messages/unread-count", admin).andExpect(jsonPath("$.count").value(0));
    }

    @Test
    void adminReplyReachesMemberWithUnreadCount() throws Exception {
        post("/api/messages", member, contentJson("Can ho tro"));
        post("/api/admin/conversations/" + member.getUser_id() + "/messages", admin, contentJson("Da nhan"))
                .andExpect(status().isCreated());
        get("/api/messages/unread-count", member).andExpect(jsonPath("$.count").value(1));
        get("/api/messages", member)
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[1].fromMe").value(false));
        get("/api/messages/unread-count", member).andExpect(jsonPath("$.count").value(0));
    }

    @Test
    void replyFromAnotherStaffStaysOnShopSide() throws Exception {
        Users sale = createUser("sale@test.com", Users.Role.SALE);
        post("/api/messages", member, contentJson("Can ho tro"));
        post("/api/admin/conversations/" + member.getUser_id() + "/messages", admin, contentJson("Da nhan"))
                .andExpect(status().isCreated());
        get("/api/admin/conversations/" + member.getUser_id() + "/messages", sale)
                .andExpect(jsonPath("$[0].fromMe").value(false))
                .andExpect(jsonPath("$[1].fromMe").value(true));
    }

    @Test
    void adminCannotReplyToUnknownMember() throws Exception {
        post("/api/admin/conversations/99999/messages", admin, contentJson("Hi")).andExpect(status().isBadRequest());
    }

    @Test
    void membersCannotSeeEachOthersMessages() throws Exception {
        post("/api/messages", member, contentJson("Rieng tu"));
        get("/api/messages", other).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void messageEndpointsAreRoleProtected() throws Exception {
        get("/api/messages", null).andExpect(status().isUnauthorized());
        get("/api/admin/conversations", member).andExpect(status().isForbidden());
        post("/api/messages", admin, contentJson("Hi")).andExpect(status().isForbidden());
    }

    @Test
    void memberMessageNotifiesAdmin() throws Exception {
        post("/api/messages", member, contentJson("Xin chao"));
        get("/api/notifications", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.unreadCount").value(1))
                .andExpect(jsonPath("$.items[0].read").value(false));
    }

    @Test
    void adminReplyNotifiesMember() throws Exception {
        post("/api/messages", member, contentJson("Xin chao"));
        post("/api/admin/conversations/" + member.getUser_id() + "/messages", admin, contentJson("Chao ban"));
        get("/api/notifications", member)
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].link").value("/messages"));
    }

    @Test
    void markNotificationReadUpdatesUnreadCount() throws Exception {
        post("/api/messages", member, contentJson("Xin chao"));
        post("/api/messages", member, contentJson("Hello 2"));
        get("/api/notifications", admin).andExpect(jsonPath("$.unreadCount").value(2));
        patch("/api/notifications/1/read", admin, null).andExpect(status().isOk());
        get("/api/notifications", admin).andExpect(jsonPath("$.unreadCount").value(1));
    }

    @Test
    void markAllNotificationsRead() throws Exception {
        post("/api/messages", member, contentJson("Xin chao"));
        post("/api/messages", member, contentJson("Hello 2"));
        patch("/api/notifications/read-all", admin, null).andExpect(status().isOk());
        get("/api/notifications", admin).andExpect(jsonPath("$.unreadCount").value(0));
    }

    @Test
    void cannotMarkOtherUsersNotificationRead() throws Exception {
        post("/api/messages", member, contentJson("Xin chao"));
        patch("/api/notifications/1/read", member, null).andExpect(status().isNotFound());
        patch("/api/notifications/99999/read", admin, null).andExpect(status().isNotFound());
    }

    @Test
    void notificationPagingIsValidated() throws Exception {
        get("/api/notifications?page=-1", member).andExpect(status().isBadRequest());
        get("/api/notifications?size=0", member).andExpect(status().isBadRequest());
        get("/api/notifications", null).andExpect(status().isUnauthorized());
    }
}
