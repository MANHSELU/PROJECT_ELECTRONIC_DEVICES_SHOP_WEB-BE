package com.example.SaleProject;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication(scanBasePackages = {"Config","Controller","DTO", "Exceptions","Filter","Interface","Mapper","Model","Repository","Services","Util"}) // Scan để quét các bean thông thường như @component
                                                                                    // @controller, @services,@Config,...
@EnableJpaRepositories(basePackages = "Repository") // Scan để quét các interface JPA như repository
@EntityScan(basePackages = "Model") // Scan để quét các lớp Entity
@EnableScheduling // Bật các job định kỳ (@Scheduled)
@EnableAsync // Bật @Async để gửi email nền
public class SaleProjectApplication {

	public static void main(String[] args) {
		SpringApplication.run(SaleProjectApplication.class, args);
	}

}
