package com.example.backend.employee.infrastructure.persistence;

import com.example.backend.employee.domain.model.EmploymentContract;
import com.example.backend.employee.domain.port.EmploymentContractRepository;
import com.example.backend.employee.infrastructure.persistence.model.EmploymentContractJpaEntity;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class JpaEmployeeContractRepository implements EmploymentContractRepository {
    private final SpringDataEmploymentContractRepository springDataRepository;

    @Override
    public boolean existsByContractNumber(String contractNumber) {
        return springDataRepository.existsByContractNumber(contractNumber);
    }

    @Override
    public Optional<EmploymentContract> findActiveMainOnDate(Long employeeId, LocalDate localDate) {
        return springDataRepository.findActiveMainOnDate(employeeId, localDate).map(this::toDomain);
    }

    @Override
    public EmploymentContract save(EmploymentContract contract) {
        EmploymentContractJpaEntity saved = springDataRepository.save(toEntity(contract));
        return toDomain(saved);
    }

    @Override
    public List<EmploymentContract> findByEmployeeId(Long employeeId) {
        return springDataRepository.findByEmployeeId(employeeId).stream().map(this::toDomain).toList();
    }

    @Override
    public List<EmploymentContract> findAllByIds(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        return springDataRepository.findAllByIdIn(ids).stream().map(this::toDomain).toList();
    }

    @Override
    public void delete(EmploymentContract contract) {
        if (contract != null && contract.getId() != null) {
            springDataRepository.deleteById(contract.getId());
        }
    }

    @Override
    public List<EmploymentContract> findExpiring(LocalDate today, LocalDate to) {
        return springDataRepository.findExpiring(today, to).stream().map(this::toDomain).toList();
    }

    @Override
    public Optional<EmploymentContract> findById(Long id) {
        return springDataRepository.findById(id).map(this::toDomain);
    }

    @Override
    public List<EmploymentContract> findOverlappingMainJobs(Long employeeId, Long excludeContractId, LocalDate start, LocalDate end) {
        return springDataRepository.findOverlappingMainJobs(
                        employeeId,
                        excludeContractId,
                        start,
                        end != null,
                        end
                ).stream()
                .map(this::toDomain)
                .toList();
    }

    @Override
    public boolean existsByPositionId(Long id) {
        return springDataRepository.existsByPositionId(id);
    }

    private EmploymentContract toDomain(EmploymentContractJpaEntity entity) {
        return EmploymentContract.rehydrate(
                entity.getId(),
                entity.getEmployeeId(),
                entity.getDepartmentId(),
                entity.getPositionId(),
                entity.getContractNumber(),
                entity.getStartDate(),
                entity.getEndDate(),
                entity.getTerminationDate(),
                entity.getContractType(),
                entity.getEmploymentType(),
                entity.getPaymentSystem(),
                entity.getRateAmount(),
                entity.getWorkHoursPerWeek(),
                entity.isMainJob()
        );
    }

    private EmploymentContractJpaEntity toEntity(EmploymentContract contract) {
        EmploymentContractJpaEntity entity = new EmploymentContractJpaEntity();
        entity.setId(contract.getId());
        entity.setEmployeeId(contract.getEmployeeId());
        entity.setDepartmentId(contract.getDepartmentId());
        entity.setPositionId(contract.getPositionId());
        entity.setContractNumber(contract.getContractNumber());
        entity.setStartDate(contract.getStartDate());
        entity.setEndDate(contract.getEndDate());
        entity.setTerminationDate(contract.getTerminationDate());
        entity.setContractType(contract.getContractType());
        entity.setEmploymentType(contract.getEmploymentType());
        entity.setPaymentSystem(contract.getPaymentSystem());
        entity.setRateAmount(contract.getRateAmount());
        entity.setWorkHoursPerWeek(contract.getWorkHoursPerWeek());
        entity.setMainJob(contract.isMainJob());
        return entity;
    }
}
