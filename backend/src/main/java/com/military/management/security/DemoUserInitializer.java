package com.military.management.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Crée les comptes de démonstration au premier démarrage.
 *
 * <p>Les mots de passe sont hachés avec BCrypt avant insertion : la base ne
 * contient jamais le mot de passe en clair. En production réelle, on
 * désactiverait ce bean ({@code app.security.demo-users.enabled=false}) et on
 * créerait les comptes via un processus d'administration.</p>
 */
@Component
@ConditionalOnProperty(name = "app.security.demo-users.enabled", havingValue = "true", matchIfMissing = true)
public class DemoUserInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoUserInitializer.class);

    /** Comptes de démonstration : identifiants affichés sur la page de login. */
    public static final String ADMIN_USERNAME = "admin";
    public static final String ADMIN_PASSWORD = "Admin@2026";
    public static final String OFFICER_USERNAME = "officier";
    public static final String OFFICER_PASSWORD = "Officier@2026";

    private final UserAccountRepository users;
    private final PasswordEncoder passwordEncoder;

    public DemoUserInitializer(UserAccountRepository users, PasswordEncoder passwordEncoder) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        createIfMissing(ADMIN_USERNAME, ADMIN_PASSWORD, "Capitaine Admin", Role.ADMIN);
        createIfMissing(OFFICER_USERNAME, OFFICER_PASSWORD, "Lieutenant Officier", Role.OFFICIER);

        if (users.count() > 0) {
            log.info("Comptes de démonstration disponibles : {} (ADMIN) et {} (OFFICIER)",
                    ADMIN_USERNAME, OFFICER_USERNAME);
        }
    }

    private void createIfMissing(String username, String rawPassword, String displayName, Role role) {
        if (users.existsByUsername(username)) {
            return;
        }
        users.save(new UserAccount(
                username,
                passwordEncoder.encode(rawPassword),
                displayName,
                role
        ));
        log.info("Compte créé : {} / {} (mot de passe de démonstration à changer)", username, role);
    }
}
