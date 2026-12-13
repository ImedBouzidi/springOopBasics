package com.military.management.domain;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Unité militaire (compagnie, escadron, bataillon...).
 *
 * <p>Exemple de relation <b>N-1 EAGER</b> : à chaque fois qu'on charge une unité,
 * sa base est chargée dans la même requête. C'est acceptable ici car la base est
 * petite, très souvent affichée, et jamais une collection géante.</p>
 */
@Entity
@Table(name = "units",
       uniqueConstraints = @UniqueConstraint(name = "uk_unit_code", columnNames = "code"))
public class Unit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(nullable = false, length = 20, unique = true)
    private String code;

    @NotBlank
    @Column(nullable = false, length = 100)
    private String name;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private UnitType type;

    /**
     * EAGER explicite : la base est chargée avec l'unité.
     * Une relation ManyToOne est EAGER par défaut en JPA, mais on l'écrit
     * volontairement pour rendre le choix visible dans le code.
     */
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "base_id", nullable = false,
                foreignKey = @ForeignKey(name = "fk_unit_base"))
    private Base base;

    /**
     * LAZY : charger une unité ne doit pas charger automatiquement des milliers
     * de militaires. Le service décide quand il en a besoin.
     */
    @OneToMany(mappedBy = "unit", fetch = FetchType.LAZY)
    private List<Personnel> personnel = new ArrayList<>();

    @OneToMany(mappedBy = "unit", fetch = FetchType.LAZY)
    private List<Mission> missions = new ArrayList<>();

    @Version
    private long version;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    protected Unit() {
    }

    public Unit(String code, String name, UnitType type, Base base) {
        this.code = requireText(code, "code");
        this.name = requireText(name, "name");
        this.type = requireType(type);
        this.base = requireBase(base);
    }

    private static String requireText(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Le champ '" + field + "' est obligatoire");
        }
        return value.trim();
    }

    private static UnitType requireType(UnitType type) {
        if (type == null) {
            throw new IllegalArgumentException("Le type d'unité est obligatoire");
        }
        return type;
    }

    private static Base requireBase(Base base) {
        if (base == null) {
            throw new IllegalArgumentException("Une unité doit appartenir à une base");
        }
        return base;
    }

    public void rename(String newName) {
        this.name = requireText(newName, "name");
    }

    public void changeType(UnitType newType) {
        this.type = requireType(newType);
    }

    public void moveTo(Base newBase) {
        this.base = requireBase(newBase);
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

    public UnitType getType() {
        return type;
    }

    public Base getBase() {
        return base;
    }

    public List<Personnel> getPersonnel() {
        return Collections.unmodifiableList(personnel);
    }

    public List<Mission> getMissions() {
        return Collections.unmodifiableList(missions);
    }

    public long getVersion() {
        return version;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
