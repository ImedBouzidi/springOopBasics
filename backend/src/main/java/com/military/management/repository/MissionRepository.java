package com.military.management.repository;

import com.military.management.domain.Mission;
import com.military.management.domain.MissionPriority;
import com.military.management.domain.MissionStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MissionRepository extends JpaRepository<Mission, Long> {

    boolean existsByCode(String code);

    Optional<Mission> findByCode(String code);

    List<Mission> findAllByStatus(MissionStatus status);

    long countByUnitId(Long unitId);

    /**
     * Détail : unité + personnel affecté chargés explicitement.
     * Sans l'EntityGraph, getAssignedPersonnel() serait LAZY et déclencherait
     * une requête supplémentaire (ou une LazyInitializationException hors session).
     */
    @EntityGraph(attributePaths = {"unit", "assignedPersonnel", "assignedPersonnel.unit"})
    @Query("select m from Mission m where m.id = :id")
    Optional<Mission> findDetailedById(@Param("id") Long id);

    /**
     * Liste : projection + sous-requête d'agrégat.
     * On évite de charger la collection assignedPersonnel pour chaque mission
     * (le fameux problème N+1).
     */
    @Query("""
            select m.id as id,
                   m.code as code,
                   m.title as title,
                   m.description as description,
                   m.status as status,
                   m.priority as priority,
                   m.startDate as startDate,
                   m.endDate as endDate,
                   m.cancellationReason as cancellationReason,
                   u.id as unitId,
                   u.code as unitCode,
                   u.name as unitName,
                   count(p) as assignedCount
            from Mission m
            join m.unit u
            left join m.assignedPersonnel p
            group by m.id, m.code, m.title, m.description, m.status, m.priority,
                     m.startDate, m.endDate, m.cancellationReason, u.id, u.code, u.name
            order by m.priority desc, m.code asc
            """)
    List<MissionSummaryProjection> findAllSummaries();

    interface MissionSummaryProjection {
        Long getId();

        String getCode();

        String getTitle();

        String getDescription();

        MissionStatus getStatus();

        MissionPriority getPriority();

        LocalDate getStartDate();

        LocalDate getEndDate();

        String getCancellationReason();

        Long getUnitId();

        String getUnitCode();

        String getUnitName();

        long getAssignedCount();
    }
}
