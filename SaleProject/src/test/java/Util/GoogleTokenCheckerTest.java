package Util;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GoogleTokenCheckerTest {

    private final GoogleTokenChecker checker = new GoogleTokenChecker();

    private static final String GOOD_JSON =
            "{\"aud\":\"my-client\",\"email\":\"a@gmail.com\",\"email_verified\":\"true\",\"name\":\"An Nguyen\"}";

    @Test
    void audienceMatches() {
        JsonNode node = checker.parse(GOOD_JSON);
        assertTrue(checker.isAudienceValid(node, "my-client"));
    }

    @Test
    void audienceWrongOrEmpty() {
        JsonNode node = checker.parse(GOOD_JSON);
        assertFalse(checker.isAudienceValid(node, "other-client"));
        assertFalse(checker.isAudienceValid(node, ""));
        assertFalse(checker.isAudienceValid(node, null));
    }

    @Test
    void emailVerifiedAsStringOrBoolean() {
        assertTrue(checker.isEmailVerified(checker.parse(GOOD_JSON)));
        assertTrue(checker.isEmailVerified(checker.parse("{\"email_verified\":true}")));
        assertFalse(checker.isEmailVerified(checker.parse("{\"email_verified\":\"false\"}")));
        assertFalse(checker.isEmailVerified(checker.parse("{}")));
    }

    @Test
    void emailAndName() {
        JsonNode node = checker.parse(GOOD_JSON);
        assertEquals("a@gmail.com", checker.getEmail(node));
        assertEquals("An Nguyen", checker.getName(node));
    }

    @Test
    void nameFallsBackToEmailPrefix() {
        JsonNode node = checker.parse("{\"email\":\"bob@gmail.com\"}");
        assertEquals("bob", checker.getName(node));
    }

    @Test
    void badJsonGivesNull() {
        assertNull(checker.parse("not json"));
        assertNull(checker.parse(""));
        assertNull(checker.parse(null));
        assertFalse(checker.isEmailVerified(null));
    }
}
