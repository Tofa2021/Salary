package com.example.backend.employee.infrastructure.persistence;

import com.example.backend.employee.infrastructure.persistence.model.EmployeeJpaEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface SpringDataEmployeeRepository extends JpaRepository<EmployeeJpaEntity, Long> {
    Optional<EmployeeJpaEntity> findByPersonnelNumber(String personnelNumber);

    boolean existsByPersonnelNumber(String personnelNumber);

    @Query(
            value = """
                    SELECT DISTINCT e FROM EmployeeJpaEntity e
                    JOIN EmploymentContractJpaEntity c ON c.employeeId = e.id
                    WHERE c.departmentId = :departmentId
                    """,
            countQuery = """
                    SELECT COUNT(DISTINCT e.id) FROM EmployeeJpaEntity e
                    JOIN EmploymentContractJpaEntity c ON c.employeeId = e.id
                    WHERE c.departmentId = :departmentId
                    """
    )
    Page<EmployeeJpaEntity> findByDepartmentId(@Param("departmentId") Long departmentId, Pageable pageable);

    @Query("""
            SELECT DISTINCT e FROM EmployeeJpaEntity e
            JOIN EmploymentContractJpaEntity c ON c.employeeId = e.id
            WHERE c.departmentId = :departmentId
            """)
    List<EmployeeJpaEntity> findByDepartmentId(@Param("departmentId") Long departmentId);

    @Query("""
            SELECT DISTINCT e FROM EmployeeJpaEntity e
            JOIN EmploymentContractJpaEntity c ON c.employeeId = e.id
            WHERE c.departmentId = :departmentId
              AND c.startDate <= :date
              AND (COALESCE(c.terminationDate, c.endDate) IS NULL OR COALESCE(c.terminationDate, c.endDate) >= :date)
            """)
    List<EmployeeJpaEntity> findActiveByDepartmentOnDate(@Param("departmentId") Long departmentId, @Param("date") LocalDate date);

    @Query("""
            SELECT COUNT(c) > 0 FROM EmploymentContractJpaEntity c
            WHERE c.departmentId = :departmentId
            """)
    boolean existsByDepartmentId(@Param("departmentId") Long departmentId);
}
