package com.example.backend.payroll.infrastructure.persistence.base;

import com.example.backend.payroll.domain.base.model.WorkNorm;
import com.example.backend.payroll.domain.base.port.WorkNormRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class JpaWorkNormRepository implements WorkNormRepository {
    private final SpringDataWorkNormRepository springDataWorkNormRepository;

    @Override
    public Optional<WorkNorm> findByYearAndMonth(int year, int month) {
        return springDataWorkNormRepository.findByYearAndMonth(year, month).map(this::toDomain);
    }

    @Override
    public List<WorkNorm> findAllByYear(int year) {
        return springDataWorkNormRepository.findAllByYear(year).stream().map(this::toDomain).toList();
    }

    @Override
    public WorkNorm save(WorkNorm norm) {
        WorkNormJpaEntity entity = springDataWorkNormRepository
                .findByYearAndMonth(norm.year(), norm.month())
                .orElseGet(WorkNormJpaEntity::new);
        entity.setYear(norm.year());
        entity.setMonth(norm.month());
        entity.setNormHours(norm.normHours());
        return toDomain(springDataWorkNormRepository.save(entity));
    }

    @Override
    public void delete(WorkNorm norm) {
        springDataWorkNormRepository.findByYearAndMonth(norm.year(), norm.month())
                .ifPresent(springDataWorkNormRepository::delete);
    }

    private WorkNorm toDomain(WorkNormJpaEntity entity) {
        return new WorkNorm(entity.getYear(), entity.getMonth(), entity.getNormHours());
    }
}
