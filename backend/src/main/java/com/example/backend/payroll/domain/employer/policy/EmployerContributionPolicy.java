package com.example.backend.payroll.domain.employer.policy;

import com.example.backend.payroll.domain.employer.exception.InvalidEmployerContributionException;
import com.example.backend.payroll.domain.employer.model.EmployerContribution;
import com.example.backend.payroll.domain.employer.model.EmployerLine;
import com.example.backend.payroll.domain.employer.model.EmployerResult;
import com.example.backend.payroll.domain.shared.model.Money;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class EmployerContributionPolicy {
    public EmployerResult calculate(Money gross, List<EmployerContribution> contributions, LocalDate date) {
        if (gross == null) {
            throw new InvalidEmployerContributionException("gross is required");
        }
        if (gross.isNegative()) {
            throw new InvalidEmployerContributionException("gross must not be negative");
        }
        if (date == null) {
            throw new InvalidEmployerContributionException("date is required");
        }

        List<EmployerContribution> items = contributions != null ? contributions : List.of();
        List<EmployerLine> lines = new ArrayList<>();
        Money total = Money.zero(gross.currency());

        for (EmployerContribution contribution : items) {
            if (contribution == null || !contribution.appliesTo(date)) {
                continue;
            }

            Money amount = gross.multiply(contribution.getRate());
            if (!amount.isZero()) {
                lines.add(new EmployerLine(contribution.getCode(), description(contribution), amount));
                total = total.add(amount);
            }
        }

        Money cost = gross.add(total);
        return new EmployerResult(lines, total, cost);
    }

    private String description(EmployerContribution contribution) {
        String percentage = contribution.getRate().value().stripTrailingZeros().toPlainString() + "%";
        return contribution.getCode() + " (" + percentage + ")";
    }
}
