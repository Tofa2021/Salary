package com.example.backend.employee.infrastructure.persistence;

import com.example.backend.employee.infrastructure.persistence.model.EmploymentContractJpaEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface SpringDataEmploymentContractRepository extends JpaRepository<EmploymentContractJpaEntity, Long> {
    List<EmploymentContractJpaEntity> findByEmployeeId(Long employeeId);

    boolean existsByContractNumber(String contractNumber);

    @Query("""
            SELECT c FROM EmploymentContractJpaEntity c
            WHERE c.employeeId = :employeeId
              AND c.startDate <= :date
              AND (COALESCE(c.terminationDate, c.endDate) IS NULL OR COALESCE(c.terminationDate, c.endDate) >= :date)
              AND c.mainJob = true
            """)
    Optional<EmploymentContractJpaEntity> findActiveMainOnDate(@Param("employeeId") Long employeeId, @Param("date") LocalDate date);

    @Query("""
            SELECT c FROM EmploymentContractJpaEntity c
            WHERE c.employeeId = :employeeId
              AND c.startDate <= :date
              AND (COALESCE(c.terminationDate, c.endDate) IS NULL OR COALESCE(c.terminationDate, c.endDate) >= :date)
            """)
    List<EmploymentContractJpaEntity> findAllActiveOnDate(@Param("employeeId") Long employeeId, @Param("date") LocalDate date);

    @Query("""
            SELECT c FROM EmploymentContractJpaEntity c
            WHERE c.terminationDate IS NULL
              AND c.endDate IS NOT NULL
              AND c.endDate BETWEEN :from AND :to
            ORDER BY c.endDate
            """)
    List<EmploymentContractJpaEntity> findExpiring(
            @Param("from") LocalDate from,
            @Param("to") LocalDate to
    );

    @Query("""
            SELECT c FROM EmploymentContractJpaEntity c
            WHERE c.employeeId = :employeeId
              AND c.mainJob = true
              AND (:excludeId IS NULL OR c.id <> :excludeId)
              AND (COALESCE(c.terminationDate, c.endDate) IS NULL OR COALESCE(c.terminationDate, c.endDate) >= :start)
              AND (:hasEndDate = false OR c.startDate <= :end)
            """)
    List<EmploymentContractJpaEntity> findOverlappingMainJobs(
            @Param("employeeId") Long employeeId,
            @Param("excludeId") Long excludeId,
            @Param("start") LocalDate start,
            @Param("hasEndDate") boolean hasEndDate,
            @Param("end") LocalDate end
    );

    List<EmploymentContractJpaEntity> findAllByIdIn(List<Long> ids);

    boolean existsByPositionId(Long id);
}
