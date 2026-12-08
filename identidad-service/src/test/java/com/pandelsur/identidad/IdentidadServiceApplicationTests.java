package com.pandelsur.identidad;

import java.security.SecureRandom;
import java.util.Base64;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@ActiveProfiles("test")
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:identidad_eft_test;MODE=MySQL",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.sql.init.mode=never"
})
class IdentidadServiceApplicationTests {

    private static final String SECRETO_JWT_DE_PRUEBA = generarSecretoDePrueba();

    @DynamicPropertySource
    static void configurarJwt(DynamicPropertyRegistry registro) {
        registro.add("PAN_DEL_SUR_JWT_SECRET", () -> SECRETO_JWT_DE_PRUEBA);
    }

    @Test
    void contextLoads() {
    }

    private static String generarSecretoDePrueba() {
        byte[] clave = new byte[32];
        new SecureRandom().nextBytes(clave);
        return Base64.getEncoder().encodeToString(clave);
    }
}