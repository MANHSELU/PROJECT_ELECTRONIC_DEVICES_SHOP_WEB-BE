package com.example.SaleProject;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

// Dùng profile test (H2) để chạy được mà không cần MySQL
@SpringBootTest
@ActiveProfiles("test")
class SaleProjectApplicationTests {

	@Test
	void contextLoads() {
	}

}
