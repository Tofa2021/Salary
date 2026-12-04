package com.example.backend.payroll.infrastructure.persistence.statutory;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface SpringDataStatutoryRateRepository extends JpaRepository<StatutoryRateJpaEntity, Long> {

    @Query("""
            SELECT s FROM StatutoryRateJpaEntity s
            WHERE s.code = :code
              AND s.validFrom <= :date
              AND (s.validTo IS NULL OR s.validTo >= :date)
            """)
    Optional<StatutoryRateJpaEntity> findActiveByCodeOnDate(
            @Param("code") String code,
            @Param("date") LocalDate date
    );

    Page<StatutoryRateJpaEntity> findByCode(String code, Pageable pageable);

    @Query("""
            SELECT COUNT(s) > 0 FROM StatutoryRateJpaEntity s
            WHERE s.code = :code
              AND (:excludeId IS NULL OR s.id <> :excludeId)
              AND (CAST(:to AS LocalDate) IS NULL OR s.validFrom <= CAST(:to AS LocalDate))
              AND (CAST(:from AS LocalDate) IS NULL OR s.validTo IS NULL OR s.validTo >= :from)
            """)
    boolean existsOverlapping(
            @Param("code") String code,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to,
            @Param("excludeId") Long excludeId
    );
}
