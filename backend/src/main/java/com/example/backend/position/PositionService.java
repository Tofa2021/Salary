package com.example.backend.position;

import com.example.backend.employee.api.EmploymentContractLookup;
import com.example.backend.position.api.dto.PositionCommand;
import com.example.backend.position.api.dto.PositionResult;
import com.example.backend.position.exception.*;
import org.springframework.context.annotation.Lazy;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Optional;

@Service
public class PositionService {
    private final SpringDataPositionRepository springDataPositionRepository;
    private final EmploymentContractLookup employmentContractLookup;

    public PositionService(
            SpringDataPositionRepository springDataPositionRepository,
            @Lazy EmploymentContractLookup employmentContractLookup
    ) {
        this.springDataPositionRepository = springDataPositionRepository;
        this.employmentContractLookup = employmentContractLookup;
    }

    @Transactional
    public PositionResult create(PositionCommand request) {
        String name = request.name();
        if (name == null || name.isBlank()) {
            throw new InvalidPositionNameException(name);
        }

        if (springDataPositionRepository.existsByName(name)) {
            throw new PositionNameAlreadyExistsException(name);
        }

        if (request.tariffCategory() == null) {
            throw new IllegalArgumentException("tariffCategory is required");
        }
        checkTariffCategory(request.tariffCategory());

        if (request.tariffCoefficient() == null) {
            throw new IllegalArgumentException("tariffCoefficient is required");
        }
        checkTariffCoefficient(request.tariffCoefficient());

        Position position = new Position(
                request.name(),
                request.tariffCategory(),
                request.tariffCoefficient(),
                request.qualificationRequirements()
        );

        return toResult(springDataPositionRepository.save(position));
    }

    @Transactional(readOnly = true)
    public Page<PositionResult> getAll(int page, int size) {
        return springDataPositionRepository.findAll(PageRequest.of(page, size)).map(this::toResult);
    }

    @Transactional(readOnly = true)
    public PositionResult getById(Long id) {
        return toResult(findById(id));
    }

    @Transactional(readOnly = true)
    public Optional<PositionResult> findByIdOptional(Long id) {
        return springDataPositionRepository.findById(id).map(this::toResult);
    }

    private Position findById(Long id) {
        return springDataPositionRepository.findById(id)
                .orElseThrow(() -> new PositionNotFoundException(id));
    }

    @Transactional
    public PositionResult update(Long id, PositionCommand request) {
        Position position = findById(id);

        if (request.name() != null) {
            if (request.name().isBlank()) {
                throw new InvalidPositionNameException(request.name());
            }

            if (!request.name().equals(position.getName())
                    && springDataPositionRepository.existsByName(request.name())) {
                throw new PositionNameAlreadyExistsException(request.name());
            }

            position.setName(request.name());
        }

        if (request.tariffCategory() != null) {
            checkTariffCategory(request.tariffCategory());
            position.setTariffCategory(request.tariffCategory());
        }

        if (request.tariffCoefficient() != null) {
            checkTariffCoefficient(request.tariffCoefficient());
            position.setTariffCoefficient(request.tariffCoefficient());
        }

        if (request.qualificationRequirements() != null) {
            position.setQualificationRequirements(request.qualificationRequirements());
        }

        return toResult(springDataPositionRepository.save(position));
    }

    private void checkTariffCategory(int tariffCategory) {
        if (tariffCategory < 1 || tariffCategory > 27) {
            throw new InvalidTariffCategoryException(tariffCategory);
        }
    }

    private void checkTariffCoefficient(BigDecimal tariffCoefficient) {
        if (tariffCoefficient.compareTo(BigDecimal.ONE) < 0) {
            throw new InvalidTariffCoefficientException(tariffCoefficient);
        }
    }

    @Transactional
    public void delete(Long id) {
        Position position = findById(id);
        if (employmentContractLookup.existsByPositionId(id)) {
            throw new PositionHasContractsException(id);
        }
        springDataPositionRepository.delete(position);
    }

    private PositionResult toResult(Position position) {
        return new PositionResult(
                position.getId(),
                position.getName(),
                position.getTariffCategory(),
                position.getTariffCoefficient(),
                position.getQualificationRequirements()
        );
    }
}
