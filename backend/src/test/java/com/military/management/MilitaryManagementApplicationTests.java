package com.military.management;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

/**
 * Test de fumée : démarre le contexte Spring complet (H2, JPA, seeder,
 * contrôleurs) pour détecter une erreur de mapping ou de configuration.
 */
@SpringBootTest
class MilitaryManagementApplicationTests {

    @Test
    void contextLoads() {
    }
}
