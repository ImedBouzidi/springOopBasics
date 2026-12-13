package com.military.management;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Point d'entrée de l'application.
 *
 * <p>@SpringBootApplication = @Configuration + @EnableAutoConfiguration + @ComponentScan.
 * Spring Boot crée le conteneur IoC, scanne le package, configure Hibernate/Tomcat
 * puis démarre le serveur web embarqué.</p>
 */
@SpringBootApplication
public class MilitaryManagementApplication {

    public static void main(String[] args) {
        SpringApplication.run(MilitaryManagementApplication.class, args);
    }
}
