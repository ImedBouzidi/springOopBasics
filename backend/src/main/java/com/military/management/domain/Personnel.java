package com.military.management.domain;

import com.military.management.exception.BusinessRuleException;
import com.military.management.oop.MissionAssignable;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Classe <b>abstraite</b> représentant tout militaire.
 *
 * <p>Pourquoi abstraite ? Parce qu'un « personnel » générique n'existe pas :
 * il est forcément soldat ou officier. La classe factorise l'état commun
 * (matricule, nom, grade, unité) et impose aux sous-classes de définir
 * {@link #category()} et {@link #monthlyAllowance()}.</p>
 *
 * <p><b>Héritage JPA</b> : stratégie JOINED. La table {@code personnel} contient
 * les champs communs, {@code soldiers} et {@code officers} contiennent les
 * champs spécifiques. C'est plus propre qu'une table unique remplie de NULL.</p>
 */
@Entity
@Table(name = "personnel",
       uniqueConstraints = @UniqueConstraint(name = "uk_personnel_matricule", columnNames = "matricule"))
@Inheritance(strategy = InheritanceType.JOINED)
@DiscriminatorColumn(name = "personnel_type", discriminatorType = DiscriminatorType.STRING, length = 20)
public abstract class Personnel implements MissionAssignable {

    private static final Pattern MATRICULE_PATTERN = Pattern.compile("^MIL-\\d{4}$");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Identité militaire immuable : aucun setter public. */
    @NotBlank
    @Column(nullable = false, length = 20, unique = true, updatable = false)
    private String matricule;

    @NotBlank
    @Column(name = "first_name", nullable = false, length = 60)
    private String firstName;

    @NotBlank
    @Column(name = "last_name", nullable = false, length = 60)
    private String lastName;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Rank rank;

    @NotNull
    @Column(name = "base_salary", nullable = false, precision = 12, scale = 2)
    private BigDecimal baseSalary;

    @Column(nullable = false)
    private boolean active = true;

    /**
     * Relation N-1 LAZY : charger 500 militaires ne doit pas charger 500 unités
     * différentes sans raison. Le service décide quand appeler getUnit().
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "unit_id", nullable = false,
                foreignKey = @ForeignKey(name = "fk_personnel_unit"))
    private Unit unit;

    /**
     * Collection d'éléments simples (pas une entité) : les compétences sont
     * stockées dans une table dédiée {@code personnel_skills}.
     * LinkedHashSet = unicité + ordre d'insertion.
     */
    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "personnel_skills",
                     joinColumns = @JoinColumn(name = "personnel_id",
                                               foreignKey = @ForeignKey(name = "fk_skill_personnel")))
    @Column(name = "skill", nullable = false, length = 50)
    private Set<String> skills = new LinkedHashSet<>();

    /**
     * Côté inverse de la relation N-N avec Mission.
     * LAZY : on ne veut pas charger toutes les missions d'un militaire
     * simplement pour afficher sa fiche.
     */
    @ManyToMany(mappedBy = "assignedPersonnel", fetch = FetchType.LAZY)
    private Set<Mission> missions = new LinkedHashSet<>();

    /** Verrouillage optimiste : détecte deux modifications concurrentes. */
    @Version
    private long version;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    /** Constructeur sans argument requis par JPA (peut être protégé). */
    protected Personnel() {
    }

    protected Personnel(String matricule,
                        String firstName,
                        String lastName,
                        Rank rank,
                        BigDecimal baseSalary,
                        Unit unit) {
        this.matricule = requireMatricule(matricule);
        this.firstName = requireText(firstName, "firstName");
        this.lastName = requireText(lastName, "lastName");
        this.rank = Objects.requireNonNull(rank, "Le grade est obligatoire");
        this.baseSalary = requireSalary(baseSalary);
        this.unit = Objects.requireNonNull(unit, "L'unité est obligatoire");
    }

    private static String requireMatricule(String matricule) {
        if (matricule == null || !MATRICULE_PATTERN.matcher(matricule).matches()) {
            throw new IllegalArgumentException("Le matricule doit respecter le format MIL-1234");
        }
        return matricule;
    }

    private static String requireText(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Le champ '" + field + "' est obligatoire");
        }
        return value.trim();
    }

    private static BigDecimal requireSalary(BigDecimal salary) {
        if (salary == null || salary.signum() < 0) {
            throw new IllegalArgumentException("Le salaire de base doit être positif ou nul");
        }
        return salary;
    }

    /** Nom complet calculé, jamais stocké en base (pas de duplication). */
    public String fullName() {
        return firstName + " " + lastName;
    }

    /**
     * Polymorphisme : chaque sous-classe renvoie sa catégorie.
     * Le contrôleur et le mapper n'ont pas besoin de connaître les sous-classes.
     */
    public abstract String category();

    /**
     * Polymorphisme : le calcul de solde dépend du type de militaire.
     * Soldier ajoute une prime de spécialité, Officer une prime de commandement.
     */
    public abstract BigDecimal monthlyAllowance();

    @Override
    public String getMatricule() {
        return matricule;
    }

    @Override
    public boolean canBeDeployed() {
        // On ne déclenche pas de requête ici : tester la référence suffit.
        return active && unit != null;
    }

    @Override
    public String assignmentLabel() {
        return rank.label() + " " + fullName() + " (" + category() + ")";
    }

    // ------------------------------------------------------------------
    // Comportements métier (encapsulation : on passe par des méthodes).
    // ------------------------------------------------------------------

    public void updateIdentity(String firstName, String lastName, BigDecimal baseSalary) {
        this.firstName = requireText(firstName, "firstName");
        this.lastName = requireText(lastName, "lastName");
        this.baseSalary = requireSalary(baseSalary);
    }

    public void changeRank(Rank newRank) {
        this.rank = Objects.requireNonNull(newRank, "Le grade est obligatoire");
    }

    /** Promotion avec contrôle : on ne peut pas rétrograder via cette méthode. */
    public void promoteTo(Rank target) {
        if (target == null) {
            throw new BusinessRuleException("Le grade cible est obligatoire");
        }
        if (!target.isHigherThan(this.rank)) {
            throw new BusinessRuleException("Le grade cible doit être supérieur au grade actuel ("
                    + this.rank.label() + ")");
        }
        this.rank = target;
    }

    public void moveTo(Unit newUnit) {
        this.unit = Objects.requireNonNull(newUnit, "L'unité est obligatoire");
    }

    public void deactivate() {
        this.active = false;
    }

    public void reactivate() {
        this.active = true;
    }

    public void replaceSkills(Set<String> newSkills) {
        this.skills.clear();
        if (newSkills == null) {
            return;
        }
        newSkills.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(skill -> !skill.isBlank())
                .forEach(this.skills::add);
    }

    public void addSkill(String skill) {
        if (skill != null && !skill.isBlank()) {
            this.skills.add(skill.trim());
        }
    }

    // ------------------------------------------------------------------
    // Getters (pas de setters publics : encapsulation).
    // ------------------------------------------------------------------

    public Long getId() {
        return id;
    }

    public String getFirstName() {
        return firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public Rank getRank() {
        return rank;
    }

    public BigDecimal getBaseSalary() {
        return baseSalary;
    }

    public boolean isActive() {
        return active;
    }

    public Unit getUnit() {
        return unit;
    }

    public Set<String> getSkills() {
        return Collections.unmodifiableSet(skills);
    }

    public Set<Mission> getMissions() {
        return Collections.unmodifiableSet(missions);
    }

    public long getVersion() {
        return version;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
