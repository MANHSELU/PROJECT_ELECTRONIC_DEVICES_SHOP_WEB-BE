package Config;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SchemaMigrationRunnerTest {

    @Test
    void migrationSqlIsIdempotentText() {
        List<String> statements = SchemaMigrationRunner.migrationStatements();
        assertTrue(statements.contains("ALTER TABLE orders MODIFY status VARCHAR(30)"));
        assertTrue(statements.contains("ALTER TABLE orders MODIFY payment_method VARCHAR(20)"));
        assertTrue(statements.contains("UPDATE orders SET status = 'READY' WHERE status = 'CONFIRMED'"));
        assertTrue(statements.contains("UPDATE orders SET needs_assembly = false WHERE needs_assembly IS NULL"));
        assertTrue(statements.contains("UPDATE orders SET pickup_at_store = false WHERE pickup_at_store IS NULL"));
        for (String sql : statements) {
            String upper = sql.toUpperCase();
            assertFalse(upper.contains("DROP"), sql);
            assertFalse(upper.contains("CREATE"), sql);
            assertFalse(upper.contains(" ADD "), sql);
            if (upper.startsWith("UPDATE")) {
                assertTrue(upper.contains(" WHERE "), sql);
            } else {
                assertTrue(upper.startsWith("ALTER TABLE") && upper.contains(" MODIFY "), sql);
            }
        }
    }

    @Test
    void onlyRunsOnMySql() {
        assertTrue(SchemaMigrationRunner.isMySql("MySQL"));
        assertFalse(SchemaMigrationRunner.isMySql("H2"));
        assertFalse(SchemaMigrationRunner.isMySql(null));
    }

    @Test
    void missingTableErrorIsIgnored() {
        assertTrue(SchemaMigrationRunner.isMissingTableError("Table 'shop.orders' doesn't exist"));
        assertFalse(SchemaMigrationRunner.isMissingTableError("Syntax error"));
        assertFalse(SchemaMigrationRunner.isMissingTableError(null));
    }
}
