package com.military.management.domain;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Une base militaire (ex. « Base Aérienne 115 »).
 *
 * <p><b>Encapsulation</b> : les champs sont privés. On ne peut pas écrire
 * {@code base.name = ""} depuis l'extérieur : on passe par {@link #rename(String)}
 * qui vérifie l'invariant métier.</p>
 */
@Entity
@Table(name = "bases",
       uniqueConstraints = {
           @UniqueConstraint(name = "uk_base_code", columnNames = "code"),
           @UniqueConstraint(name = "uk_base_name", columnNames = "name")
       })
public class Base {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(nullable = false, length = 20, unique = true)
    private String code;

    @NotBlank
    @Column(nullable = false, length = 100, unique = true)
    private String name;

    @NotBlank
    @Column(nullable = false, length = 120)
    private String location;

    /**
     * Relation 1-N chargée en LAZY (par défaut pour @OneToMany).
     * On ne charge les unités que si on appelle réellement getUnits().
     */
    @OneToMany(mappedBy = "base", fetch = FetchType.LAZY)
    private List<Unit> units = new ArrayList<>();

    @Version
    private long version;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    /** Constructeur protégé exigé par JPA. */
    protected Base() {
    }

    public Base(String code, String name, String location) {
        this.code = requireText(code, "code");
        this.name = requireText(name, "name");
        this.location = requireText(location, "location");
    }

    private static String requireText(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Le champ '" + field + "' est obligatoire");
        }
        return value.trim();
    }

    /** Comportement métier : renommer proprement, avec validation. */
    public void rename(String newName) {
        this.name = requireText(newName, "name");
    }

    public void changeCode(String newCode) {
        this.code = requireText(newCode, "code");
    }

    public void relocate(String newLocation) {
        this.location = requireText(newLocation, "location");
    }

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public String getLocation() {
        return location;
    }

    /** Liste non modifiable : l'extérieur ne peut pas casser la collection. */
    public List<Unit> getUnits() {
        return Collections.unmodifiableList(units);
    }

    public long getVersion() {
        return version;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
