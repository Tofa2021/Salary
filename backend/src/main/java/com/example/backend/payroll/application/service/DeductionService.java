package com.example.backend.payroll.application.service;

import com.example.backend.employee.api.EmploymentContractLookup;
import com.example.backend.payroll.api.dto.deduction.ChangeDeductionPeriodCommand;
import com.example.backend.payroll.api.dto.deduction.ChangeDeductionValueCommand;
import com.example.backend.payroll.api.dto.deduction.CreateDeductionCommand;
import com.example.backend.payroll.api.dto.deduction.DeductionResultDto;
import com.example.backend.payroll.domain.deduction.exception.DeductionNotFoundException;
import com.example.backend.payroll.domain.deduction.exception.InvalidDeductionException;
import com.example.backend.payroll.domain.deduction.model.Deduction;
import com.example.backend.payroll.domain.deduction.port.DeductionRepository;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import lombok.RequiredArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@RequiredArgsConstructor
public class DeductionService {
    private final DeductionRepository deductionRepository;
    private final EmploymentContractLookup contractLookup;

    public DeductionResultDto create(CreateDeductionCommand command) {
        contractLookup.findById(command.contractId())
                .orElseThrow(() -> new InvalidDeductionException("contract not found: " + command.contractId()));

        Deduction deduction = Deduction.create(
                command.contractId(),
                command.type(),
                command.description(),
                command.percentage(),
                command.fixedAmount(),
                command.deductionBase(),
                command.validPeriod()
        );
        return toResult(deductionRepository.save(deduction));
    }

    public DeductionResultDto getById(Long id) {
        return toResult(findById(id));
    }

    public List<DeductionResultDto> getByContract(Long contractId, LocalDate date) {
        return deductionRepository.findActiveByContractOnDate(contractId, date).stream()
                .map(this::toResult)
                .toList();
    }

    public DeductionResultDto changeValue(Long id, ChangeDeductionValueCommand command) {
        Deduction deduction = findById(id);
        deduction.changeValue(
                command.type(),
                command.description(),
                command.percentage(),
                command.fixedAmount(),
                command.deductionBase()
        );
        return toResult(deductionRepository.save(deduction));
    }

    public DeductionResultDto changePeriod(Long id, ChangeDeductionPeriodCommand command) {
        Deduction deduction = findById(id);
        deduction.changePeriod(command.validPeriod());
        return toResult(deductionRepository.save(deduction));
    }

    public void delete(Long id) {
        deductionRepository.delete(findById(id));
    }

    public PageResult<DeductionResultDto> getAll(PageRequest pageRequest) {
        return deductionRepository.findAll(pageRequest).map(this::toResult);
    }

    public PageResult<DeductionResultDto> getByContract(Long contractId, PageRequest pageRequest) {
        contractLookup.findById(contractId)
                .orElseThrow(() -> new InvalidDeductionException("contract not found: " + contractId));
        return deductionRepository.findByContract(contractId, pageRequest).map(this::toResult);
    }

    private Deduction findById(Long id) {
        return deductionRepository.findById(id)
                .orElseThrow(() -> new DeductionNotFoundException(id));
    }

    private DeductionResultDto toResult(Deduction deduction) {
        return new DeductionResultDto(
                deduction.getId(),
                deduction.getContractId(),
                deduction.getType() != null ? deduction.getType().name() : null,
                deduction.getDescription(),
                deduction.getPercentage() != null ? deduction.getPercentage().value() : null,
                deduction.getFixedAmount() != null ? deduction.getFixedAmount().amount() : null,
                deduction.getFixedAmount() != null ? deduction.getFixedAmount().currency().getCurrencyCode() : null,
                deduction.getBase() != null ? deduction.getBase().name() : null,
                deduction.getValidPeriod().start(),
                deduction.getValidPeriod().end()
        );
    }
}
