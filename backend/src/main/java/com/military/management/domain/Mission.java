package com.military.management.domain;

import com.military.management.exception.BusinessRuleException;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Objects;
import java.util.Set;

/**
 * Une mission opérationnelle.
 *
 * <p>Cette entité montre deux extrêmes de chargement :</p>
 * <ul>
 *   <li>{@code unit} est <b>EAGER</b> : on a presque toujours besoin du nom de
 *       l'unité pour afficher une mission ;</li>
 *   <li>{@code assignedPersonnel} est <b>LAZY</b> : la liste peut être grande
 *       et n'est utile que sur la fiche détaillée.</li>
 * </ul>
 *
 * <p>Les transitions de statut sont contrôlées ici : le contrôleur ne peut pas
 * mettre n'importe quel statut directement.</p>
 */
@Entity
@Table(name = "missions",
       uniqueConstraints = @UniqueConstraint(name = "uk_mission_code", columnNames = "code"))
public class Mission {

    private static final int MAX_ASSIGNED = 10;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(nullable = false, length = 30, unique = true, updatable = false)
    private String code;

    @NotBlank
    @Column(nullable = false, length = 150)
    private String title;

    @Column(length = 1000)
    private String description;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MissionStatus status = MissionStatus.PLANIFIEE;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MissionPriority priority = MissionPriority.NORMALE;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(name = "cancellation_reason", length = 500)
    private String cancellationReason;

    /**
     * EAGER explicite : le nom de l'unité est affiché dans toutes les listes.
     * Une seule requête avec jointure évite le N+1 sur ce champ.
     */
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "unit_id", nullable = false,
                foreignKey = @ForeignKey(name = "fk_mission_unit"))
    private Unit unit;

    /**
     * N-N LAZY : les personnes affectées sont dans une table de jointure.
     * On utilise un Set pour interdire les doublons d'affectation.
     */
    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "mission_personnel",
               joinColumns = @JoinColumn(name = "mission_id",
                                         foreignKey = @ForeignKey(name = "fk_mission_personnel_mission")),
               inverseJoinColumns = @JoinColumn(name = "personnel_id",
                                                foreignKey = @ForeignKey(name = "fk_mission_personnel_person")))
    private Set<Personnel> assignedPersonnel = new LinkedHashSet<>();

    @Version
    private long version;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    protected Mission() {
    }

    public Mission(String code,
                   String title,
                   String description,
                   MissionPriority priority,
                   LocalDate startDate,
                   LocalDate endDate,
                   Unit unit) {
        this.code = requireText(code, "code");
        this.title = requireText(title, "title");
        this.description = description;
        this.priority = priority == null ? MissionPriority.NORMALE : priority;
        this.startDate = startDate;
        this.endDate = endDate;
        this.unit = Objects.requireNonNull(unit, "L'unité de la mission est obligatoire");
        validateDates();
    }

    private static String requireText(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Le champ '" + field + "' est obligatoire");
        }
        return value.trim();
    }

    private void validateDates() {
        if (startDate != null && endDate != null && endDate.isBefore(startDate)) {
            throw new BusinessRuleException("La date de fin ne peut pas précéder la date de début");
        }
    }

    // ------------------------------------------------------------------
    // Règles métier
    // ------------------------------------------------------------------

    public void updateDetails(String title,
                              String description,
                              MissionPriority priority,
                              LocalDate startDate,
                              LocalDate endDate,
                              Unit unit) {
        if (status != MissionStatus.PLANIFIEE) {
            throw new BusinessRuleException("Seule une mission planifiée peut être modifiée");
        }
        this.title = requireText(title, "title");
        this.description = description;
        this.priority = priority == null ? MissionPriority.NORMALE : priority;
        this.startDate = startDate;
        this.endDate = endDate;
        this.unit = Objects.requireNonNull(unit, "L'unité de la mission est obligatoire");
        validateDates();
    }

    public void assign(Personnel person) {
        if (status != MissionStatus.PLANIFIEE) {
            throw new BusinessRuleException("On ne peut affecter du personnel qu'à une mission planifiée");
        }
        if (person == null) {
            throw new BusinessRuleException("Le personnel à affecter est obligatoire");
        }
        if (!person.canBeDeployed()) {
            throw new BusinessRuleException("Le personnel " + person.getMatricule()
                    + " est inactif et ne peut pas être déployé");
        }
        if (assignedPersonnel.contains(person)) {
            throw new BusinessRuleException("Le personnel " + person.getMatricule()
                    + " est déjà affecté à cette mission");
        }
        if (assignedPersonnel.size() >= MAX_ASSIGNED) {
            throw new BusinessRuleException("Une mission ne peut pas dépasser "
                    + MAX_ASSIGNED + " personnes");
        }
        assignedPersonnel.add(person);
    }

    public void unassign(Personnel person) {
        if (status != MissionStatus.PLANIFIEE) {
            throw new BusinessRuleException("On ne peut retirer du personnel qu'avant le début de la mission");
        }
        if (!assignedPersonnel.remove(person)) {
            throw new BusinessRuleException("Ce personnel n'est pas affecté à la mission");
        }
    }

    public void start() {
        if (status != MissionStatus.PLANIFIEE) {
            throw new BusinessRuleException("Seule une mission planifiée peut démarrer");
        }
        if (assignedPersonnel.isEmpty()) {
            throw new BusinessRuleException("Impossible de démarrer une mission sans personnel affecté");
        }
        this.status = MissionStatus.EN_COURS;
        this.startDate = startDate == null ? LocalDate.now() : startDate;
    }

    public void complete() {
        if (status != MissionStatus.EN_COURS) {
            throw new BusinessRuleException("Seule une mission en cours peut être terminée");
        }
        this.status = MissionStatus.TERMINEE;
        this.endDate = LocalDate.now();
    }

    public void cancel(String reason) {
        if (status == MissionStatus.TERMINEE) {
            throw new BusinessRuleException("Une mission terminée ne peut pas être annulée");
        }
        this.status = MissionStatus.ANNULEE;
        this.cancellationReason = reason;
    }

    // ------------------------------------------------------------------
    // Getters
    // ------------------------------------------------------------------

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public MissionStatus getStatus() {
        return status;
    }

    public MissionPriority getPriority() {
        return priority;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public String getCancellationReason() {
        return cancellationReason;
    }

    public Unit getUnit() {
        return unit;
    }

    public Set<Personnel> getAssignedPersonnel() {
        return Collections.unmodifiableSet(assignedPersonnel);
    }

    public int assignedCount() {
        return assignedPersonnel.size();
    }

    public long getVersion() {
        return version;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
