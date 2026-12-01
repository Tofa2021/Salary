package com.example.backend.payroll.infrastructure.persistence.accrual;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface BonusRuleSpringDataRepository extends JpaRepository<BonusRuleJpaEntity, Long> {
    @Query("""
            SELECT b FROM BonusRuleJpaEntity b
            WHERE (b.positionId = :positionId OR b.contractId = :contractId)
              AND b.validFrom <= :date
              AND (b.validTo IS NULL OR b.validTo >= :date)
            """)
    List<BonusRuleJpaEntity> findAllActiveByPositionOrContractOnDate(
            @Param("positionId") Long positionId,
            @Param("contractId") Long contractId,
            @Param("date") LocalDate date
    );

}
