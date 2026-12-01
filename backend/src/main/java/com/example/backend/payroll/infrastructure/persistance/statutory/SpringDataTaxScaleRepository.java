package com.example.backend.payroll.infrastructure.persistance.statutory;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface SpringDataTaxScaleRepository extends JpaRepository<TaxScaleJpaEntity, Long> {
    @Query("""
            SELECT s FROM TaxScaleJpaEntity s
            WHERE s.code = :code
              AND s.validFrom <= :date
              AND (s.validTo IS NULL OR s.validTo >= :date)
            """)
    Optional<TaxScaleJpaEntity> findActiveByCodeOnDate(
            @Param("code") String code,
            @Param("date") LocalDate date
    );

    @Query("""
            SELECT COUNT(s) > 0 FROM TaxScaleJpaEntity s
            WHERE s.code = :code
              AND (:excludeId IS NULL OR s.id <> :excludeId)
              AND s.validFrom <= COALESCE(:validTo, s.validFrom)
              AND (s.validTo IS NULL OR s.validTo >= :validFrom)
            """)
    boolean existsOverlapping(
            @Param("code") String code,
            @Param("validFrom") LocalDate validFrom,
            @Param("validTo") LocalDate validTo,
            @Param("excludeId") Long excludeId
    );

    Page<TaxScaleJpaEntity> findByCode(String code, Pageable pageable);
}