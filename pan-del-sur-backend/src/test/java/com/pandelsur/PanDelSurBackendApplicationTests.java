package com.pandelsur;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

@SpringBootTest
@ActiveProfiles("test")
@TestPropertySource("classpath:operaciones-test.properties")
class PanDelSurBackendApplicationTests {

    @Test
    void contextLoads() {
    }
}