package com.military.management.repository;

import com.military.management.domain.Unit;
import com.military.management.domain.UnitType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UnitRepository extends JpaRepository<Unit, Long> {

    boolean existsByCode(String code);

    Optional<Unit> findByCode(String code);

    /**
     * EntityGraph : charge la base dans la même requête.
     * Sans cela, Unit.base est EAGER, donc Hibernate ferait déjà une jointure ;
     * l'annotation rend l'intention explicite et évite les surprises.
     */
    @EntityGraph(attributePaths = "base")
    @Query("select u from Unit u order by u.code")
    List<Unit> findAllDetailed();

    @EntityGraph(attributePaths = "base")
    @Query("select u from Unit u where u.id = :id")
    Optional<Unit> findDetailedById(@Param("id") Long id);

    long countByBaseId(Long baseId);

    /**
     * Projection : on ne charge pas les entités, on ne lit que les colonnes
     * nécessaires. Les compteurs évitent le N+1 des collections LAZY.
     */
    @Query("""
            select u.id as id,
                   u.code as code,
                   u.name as name,
                   u.type as type,
                   b.id as baseId,
                   b.code as baseCode,
                   b.name as baseName,
                   (select count(p) from Personnel p where p.unit = u) as personnelCount,
                   (select count(m) from Mission m where m.unit = u) as missionCount
            from Unit u
            join u.base b
            order by u.code
            """)
    List<UnitSummaryProjection> findAllSummaries();

    interface UnitSummaryProjection {
        Long getId();

        String getCode();

        String getName();

        UnitType getType();

        Long getBaseId();

        String getBaseCode();

        String getBaseName();

        long getPersonnelCount();

        long getMissionCount();
    }
}
