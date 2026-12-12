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

    @Query(value = """
            SELECT COUNT(*) > 0 FROM statutory_rates s
            WHERE s.code = :code
              AND (:excludeId IS NULL OR s.id <> :excludeId)
              AND (:to IS NULL OR s.valid_from <= :to)
              AND (s.valid_to IS NULL OR s.valid_to >= :from)
            """, nativeQuery = true)
    boolean existsOverlapping(
            @Param("code") String code,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to,
            @Param("excludeId") Long excludeId
    );
}
