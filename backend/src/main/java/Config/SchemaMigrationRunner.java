package Config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.ArrayList;
import java.util.List;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class SchemaMigrationRunner implements ApplicationRunner {
    @Autowired
    private DataSource dataSource;
    @Autowired
    private JdbcTemplate jdbcTemplate;

    public static List<String> migrationStatements() {
        List<String> statements = new ArrayList<>();
        statements.add("ALTER TABLE orders MODIFY status VARCHAR(30)");
        statements.add("ALTER TABLE orders MODIFY payment_method VARCHAR(20)");
        statements.add("UPDATE orders SET status = 'READY' WHERE status = 'CONFIRMED'");
        statements.add("UPDATE orders SET source = 'WEB' WHERE source IS NULL");
        statements.add("UPDATE orders SET deposit_amount = 0 WHERE deposit_amount IS NULL");
        statements.add("UPDATE orders SET needs_assembly = false WHERE needs_assembly IS NULL");
        statements.add("UPDATE orders SET pickup_at_store = false WHERE pickup_at_store IS NULL");
        statements.add("ALTER TABLE order_status_history MODIFY from_status VARCHAR(30)");
        statements.add("ALTER TABLE order_status_history MODIFY to_status VARCHAR(30)");
        statements.add("UPDATE order_status_history SET from_status = 'READY' WHERE from_status = 'CONFIRMED'");
        statements.add("UPDATE order_status_history SET to_status = 'READY' WHERE to_status = 'CONFIRMED'");
        statements.add("UPDATE order_detail SET line_type = 'STOCK' WHERE line_type IS NULL");
        statements.add("UPDATE order_detail SET fulfillment = 'RESERVED' WHERE fulfillment IS NULL");
        statements.add("UPDATE order_detail d JOIN orders o ON d.order_id = o.order_id"
                + " JOIN quote_line q ON q.quote_id = o.quote_id AND q.name = d.name AND q.line_type = 'CUSTOM'"
                + " SET d.warranty_months = q.warranty_months"
                + " WHERE d.warranty_months IS NULL AND d.line_type = 'CUSTOM' AND q.warranty_months IS NOT NULL");
        statements.add("UPDATE order_detail d JOIN products p ON d.product_id = p.product_id"
                + " SET d.warranty_months = p.warranty_months"
                + " WHERE d.warranty_months IS NULL AND p.warranty_months IS NOT NULL");
        statements.add("ALTER TABLE users MODIFY role VARCHAR(20)");
        statements.add("ALTER TABLE payments MODIFY method VARCHAR(20)");
        statements.add("ALTER TABLE stock_movement MODIFY movement_type VARCHAR(30)");
        return statements;
    }

    public static boolean isMySql(String databaseName) {
        if (databaseName == null) {
            return false;
        }
        return databaseName.toLowerCase().contains("mysql");
    }

    public static boolean isMissingTableError(String message) {
        if (message == null) {
            return false;
        }
        String text = message.toLowerCase();
        return text.contains("doesn't exist") || text.contains("does not exist") || text.contains("unknown table");
    }

    @Override
    public void run(ApplicationArguments args) {
        String databaseName = readDatabaseName();
        if (!isMySql(databaseName)) {
            return;
        }
        List<String> statements = migrationStatements();
        for (String sql : statements) {
            runOne(sql);
        }
    }

    private String readDatabaseName() {
        try (Connection connection = dataSource.getConnection()) {
            return connection.getMetaData().getDatabaseProductName();
        } catch (Exception ex) {
            System.out.println("Không đọc được loại cơ sở dữ liệu: " + ex.getMessage());
            return null;
        }
    }

    private void runOne(String sql) {
        try {
            jdbcTemplate.execute(sql);
        } catch (Exception ex) {
            if (isMissingTableError(ex.getMessage())) {
                return;
            }
            System.out.println("Không chạy được lệnh migrate: " + sql + " - " + ex.getMessage());
        }
    }
}
