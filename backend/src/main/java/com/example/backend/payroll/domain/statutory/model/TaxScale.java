package com.example.backend.payroll.domain.statutory.model;

import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.statutory.exception.InvalidTaxScaleException;
import lombok.Getter;

import java.time.LocalDate;
import java.util.Currency;
import java.util.List;

@Getter
public class TaxScale {
    private Long id;
    private String code;
    private String name;
    private List<TaxBracket> brackets;
    private DateRange validPeriod;

    private TaxScale() {
    }

    public static TaxScale create(
            String code,
            String name,
            List<TaxBracket> brackets,
            DateRange validPeriod
    ) {
        validate(code, brackets, validPeriod);
        TaxScale scale = new TaxScale();
        scale.code = code.trim();
        scale.name = name;
        scale.brackets = List.copyOf(brackets);
        scale.validPeriod = validPeriod;
        return scale;
    }

    public static TaxScale rehydrate(
            Long id,
            String code,
            String name,
            List<TaxBracket> brackets,
            DateRange validPeriod
    ) {
        TaxScale scale = new TaxScale();
        scale.id = id;
        scale.code = code;
        scale.name = name;
        scale.brackets = brackets == null ? List.of() : List.copyOf(brackets);
        scale.validPeriod = validPeriod;
        return scale;
    }

    private static void validate(String code, List<TaxBracket> brackets, DateRange validPeriod) {
        if (code == null || code.isBlank()) {
            throw new InvalidTaxScaleException("code is required");
        }
        if (validPeriod == null) {
            throw new InvalidTaxScaleException("validPeriod is required");
        }
        validateBrackets(brackets);
    }

    private static void validateBrackets(List<TaxBracket> brackets) {
        if (brackets == null || brackets.isEmpty()) {
            throw new InvalidTaxScaleException("brackets must not be empty");
        }
        Currency currency = brackets.get(0).currency();
        for (int i = 0; i < brackets.size(); i++) {
            TaxBracket current = brackets.get(i);
            if (!current.currency().equals(currency)) {
                throw new InvalidTaxScaleException("all brackets must share the same currency");
            }
            if (i > 0) {
                TaxBracket prev = brackets.get(i - 1);
                if (prev.upperBound() == null) {
                    throw new InvalidTaxScaleException("unbounded bracket must be the last one");
                }
                if (current.lowerBound().isLessThan(prev.upperBound())) {
                    throw new InvalidTaxScaleException("brackets must not overlap");
                }
            }
        }
    }

    public boolean appliesTo(LocalDate date) {
        return date != null && validPeriod.contains(date);
    }

    public Money calculateTax(Money taxableBase) {
        if (taxableBase == null) {
            throw new InvalidTaxScaleException("taxableBase is required");
        }
        Money total = Money.zero(taxableBase.currency());
        for (TaxBracket bracket : brackets) {
            total = total.add(bracket.calculateTax(taxableBase));
        }
        return total;
    }

    public void changeBrackets(String name, List<TaxBracket> brackets) {
        validateBrackets(brackets);
        this.name = name;
        this.brackets = List.copyOf(brackets);
    }

    public void changePeriod(DateRange validPeriod) {
        if (validPeriod == null) {
            throw new InvalidTaxScaleException("validPeriod is required");
        }
        this.validPeriod = validPeriod;
    }
}
