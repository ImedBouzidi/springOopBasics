package com.military.management.repository;

import com.military.management.domain.Personnel;
import com.military.management.domain.Rank;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PersonnelRepository extends JpaRepository<Personnel, Long> {

    boolean existsByMatricule(String matricule);

    Optional<Personnel> findByMatricule(String matricule);

    @Override
    @EntityGraph(attributePaths = {"unit", "skills"})
    Page<Personnel> findAll(Pageable pageable);

    @EntityGraph(attributePaths = "unit")
    Page<Personnel> findByUnitId(Long unitId, Pageable pageable);

    @EntityGraph(attributePaths = "unit")
    @Query("""
            select p from Personnel p
            where lower(p.firstName) like lower(concat('%', :term, '%'))
               or lower(p.lastName)  like lower(concat('%', :term, '%'))
               or lower(p.matricule) like lower(concat('%', :term, '%'))
            """)
    Page<Personnel> search(@Param("term") String term, Pageable pageable);

    @EntityGraph(attributePaths = "unit")
    @Query("""
            select p from Personnel p
            where p.unit.id = :unitId
              and (lower(p.firstName) like lower(concat('%', :term, '%'))
                or lower(p.lastName)  like lower(concat('%', :term, '%'))
                or lower(p.matricule) like lower(concat('%', :term, '%')))
            """)
    Page<Personnel> searchByUnit(@Param("unitId") Long unitId,
                                 @Param("term") String term,
                                 Pageable pageable);

    /**
     * Fiche détaillée : on charge l'unité, sa base et les compétences en une
     * requête. L'équipement du soldat reste LAZY et sera chargé seulement si
     * le mapper le demande (une requête de plus, uniquement sur le détail).
     */
    @EntityGraph(attributePaths = {"unit", "unit.base", "skills"})
    @Query("select p from Personnel p where p.id = :id")
    Optional<Personnel> findDetailedById(@Param("id") Long id);

    long countByUnitId(Long unitId);

    @EntityGraph(attributePaths = {"unit", "skills"})
    List<Personnel> findAllByUnitId(Long unitId);

    @Query("select p.rank as rank, count(p) as total from Personnel p group by p.rank")
    List<RankCountProjection> countByRank();

    interface RankCountProjection {
        Rank getRank();

        long getTotal();
    }
}
