package com.example.backend.payroll.infrastructure.persistance.deduction;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface SpringDataDeductionRepository extends JpaRepository<DeductionJpaEntity, Long> {
    @Query("""
            SELECT d FROM DeductionJpaEntity d
            WHERE d.contractId = :contractId
              AND d.validFrom <= :date
              AND (d.validTo IS NULL OR d.validTo >= :date)
            """)
    List<DeductionJpaEntity> findActiveByContractOnDate(@Param("contractId") Long contractId, @Param("date") LocalDate date);

    Page<DeductionJpaEntity> findByContractId(Long contractId, Pageable pageable);
}
