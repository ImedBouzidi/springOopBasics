package com.military.management.security;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Test d'intégration du parcours d'authentification sur un vrai serveur HTTP.
 *
 * <p>On ne simule pas Spring Security : on démarre l'application sur un port
 * aléatoire, on appelle réellement {@code /api/auth/login}, puis on vérifie que
 * le jeton ouvre (ou non) les endpoints protégés. C'est le test qui aurait
 * détecté une chaîne de filtres mal configurée.</p>
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AuthFlowTest {

    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    @Value("${local.server.port}")
    private int port;

    @Test
    void loginGrantsAccessAndLogoutRevokesTheToken() throws Exception {
        HttpResponse<String> login = post("/api/auth/login",
                """
                {"username":"admin","password":"Admin@2026"}
                """, null);

        assertThat(login.statusCode()).isEqualTo(200);
        assertThat(login.headers().firstValue("Content-Type").orElse(""))
                .contains("application/json");

        String token = JsonPath.read(login.body(), "$.accessToken");
        assertThat(token).isNotBlank();
        assertThat(JsonPath.<String>read(login.body(), "$.tokenType")).isEqualTo("Bearer");
        assertThat(JsonPath.<String>read(login.body(), "$.user.username")).isEqualTo("admin");
        assertThat(JsonPath.<String>read(login.body(), "$.user.role")).isEqualTo("ADMIN");

        // Sans jeton : 401.
        assertThat(get("/api/personnel", null).statusCode()).isEqualTo(401);

        // Avec le jeton : 200.
        HttpResponse<String> personnel = get("/api/personnel", token);
        assertThat(personnel.statusCode()).isEqualTo(200);
        assertThat(JsonPath.<Integer>read(personnel.body(), "$.totalElements")).isPositive();

        // Le profil courant est accessible.
        assertThat(get("/api/auth/me", token).statusCode()).isEqualTo(200);

        // Logout : le jeton est révoqué immédiatement…
        assertThat(post("/api/auth/logout", "", token).statusCode()).isEqualTo(204);

        // …et ne peut plus servir, même s'il n'a pas encore expiré.
        assertThat(get("/api/auth/me", token).statusCode()).isEqualTo(401);
    }

    @Test
    void badCredentialsReturnAJson401() throws Exception {
        HttpResponse<String> response = post("/api/auth/login",
                """
                {"username":"admin","password":"mauvais-mot-de-passe"}
                """, null);

        assertThat(response.statusCode()).isEqualTo(401);
        assertThat(response.headers().firstValue("Content-Type").orElse(""))
                .contains("application/json");
        assertThat(JsonPath.<String>read(response.body(), "$.message"))
                .contains("Identifiants invalides");
    }

    @Test
    void missingTokenProducesTheStandardApiErrorShape() throws Exception {
        HttpResponse<String> response = get("/api/personnel", null);

        assertThat(response.statusCode()).isEqualTo(401);
        assertThat(JsonPath.<Integer>read(response.body(), "$.status")).isEqualTo(401);
        assertThat(JsonPath.<String>read(response.body(), "$.path")).isEqualTo("/api/personnel");
        assertThat(JsonPath.<Object>read(response.body(), "$.fieldErrors")).isNotNull();
    }

    private HttpResponse<String> post(String path, String body, String token) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(uri(path))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body));
        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> get(String path, String token) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(uri(path)).GET();
        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private URI uri(String path) {
        return URI.create("http://localhost:" + port + path);
    }
}
