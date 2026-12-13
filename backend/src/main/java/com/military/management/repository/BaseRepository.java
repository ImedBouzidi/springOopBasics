package com.military.management.repository;

import com.military.management.domain.Base;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BaseRepository extends JpaRepository<Base, Long> {

    boolean existsByCode(String code);

    boolean existsByName(String name);

    Optional<Base> findByCode(String code);
}
