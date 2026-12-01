package com.example.backend.payroll.application.service;

import com.example.backend.payroll.api.dto.statutory.*;
import com.example.backend.payroll.domain.statutory.exception.InvalidTaxScaleException;
import com.example.backend.payroll.domain.statutory.exception.TaxScaleNotFoundException;
import com.example.backend.payroll.domain.statutory.model.TaxBracket;
import com.example.backend.payroll.domain.statutory.model.TaxScale;
import com.example.backend.payroll.domain.statutory.port.TaxScaleRepository;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import lombok.RequiredArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@RequiredArgsConstructor
public class TaxScaleService {
    private final TaxScaleRepository taxScaleRepository;

    public TaxScaleResult create(CreateTaxScaleCommand command) {
        if (taxScaleRepository.existsOverlapping(command.code(), command.validPeriod(), null)) {
            throw new InvalidTaxScaleException("overlapping tax scale for code " + command.code());
        }
        List<TaxBracket> brackets = toDomainBrackets(command.brackets());
        TaxScale scale = TaxScale.create(command.code(), command.name(), brackets, command.validPeriod());
        return toResult(taxScaleRepository.save(scale));
    }

    public TaxScaleResult getById(Long id) {
        return toResult(findById(id));
    }

    public TaxScaleResult getActual(String code, LocalDate date) {
        return taxScaleRepository.findActiveByCodeOnDate(code, date)
                .map(this::toResult)
                .orElseThrow(() -> new TaxScaleNotFoundException(code, date));
    }

    public PageResult<TaxScaleResult> getAll(String code, PageRequest pageRequest) {
        if (code != null && !code.isBlank()) {
            return taxScaleRepository.findByCode(code, pageRequest).map(this::toResult);
        }
        return taxScaleRepository.findAll(pageRequest).map(this::toResult);
    }

    public TaxScaleResult changeBrackets(Long id, ChangeTaxScaleBracketsCommand command) {
        TaxScale scale = findById(id);
        scale.changeBrackets(command.name(), toDomainBrackets(command.brackets()));
        return toResult(taxScaleRepository.save(scale));
    }

    public TaxScaleResult changePeriod(Long id, ChangeTaxScalePeriodCommand command) {
        TaxScale scale = findById(id);
        if (taxScaleRepository.existsOverlapping(scale.getCode(), command.validPeriod(), id)) {
            throw new InvalidTaxScaleException("overlapping tax scale for code " + scale.getCode());
        }
        scale.changePeriod(command.validPeriod());
        return toResult(taxScaleRepository.save(scale));
    }

    public void delete(Long id) {
        taxScaleRepository.delete(findById(id));
    }

    private TaxScale findById(Long id) {
        return taxScaleRepository.findById(id)
                .orElseThrow(() -> new TaxScaleNotFoundException(id));
    }

    private List<TaxBracket> toDomainBrackets(List<TaxBracketDto> dtos) {
        if (dtos == null) {
            return List.of();
        }
        return dtos.stream()
                .map(d -> new TaxBracket(d.lowerBound(), d.upperBound(), d.rate()))
                .toList();
    }

    private TaxScaleResult toResult(TaxScale scale) {
        List<TaxBracketDto.View> views = scale.getBrackets().stream()
                .map(b -> new TaxBracketDto.View(
                        b.lowerBound().amount(),
                        b.upperBound() != null ? b.upperBound().amount() : null,
                        b.rate().value(),
                        b.currency().getCurrencyCode()
                ))
                .toList();

        return new TaxScaleResult(
                scale.getId(),
                scale.getCode(),
                scale.getName(),
                views,
                scale.getValidPeriod().start(),
                scale.getValidPeriod().end()
        );
    }
}
