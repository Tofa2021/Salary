package com.example.backend.payroll.domain.statutory.service;

import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.statutory.model.StatutoryLine;
import com.example.backend.payroll.domain.statutory.model.StatutoryRate;
import com.example.backend.payroll.domain.statutory.model.StatutoryResult;
import com.example.backend.payroll.domain.statutory.model.TaxScale;
import com.example.backend.payroll.domain.statutory.policy.IncomeTaxPolicy;
import com.example.backend.payroll.domain.statutory.policy.SocialContributionPolicy;
import lombok.RequiredArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@RequiredArgsConstructor
public class StatutoryCalculator {
    private final IncomeTaxPolicy incomeTaxPolicy;
    private final SocialContributionPolicy socialPolicy;

    public StatutoryResult calculate(Money gross, StatutoryRate incomeTaxRate, StatutoryRate socialRate) {
        Money tax = incomeTaxPolicy.calculate(gross, incomeTaxRate);
        String taxPercents = incomeTaxRate.getRate().value().stripTrailingZeros().toPlainString() + "%";
        String taxDescription = "Подоходный налог (" + taxPercents + ")";
        return buildResult(gross, tax, taxDescription, socialRate);
    }

    public StatutoryResult calculate(Money gross, TaxScale incomeTaxScale, StatutoryRate socialRate) {
        Money tax = incomeTaxPolicy.calculate(gross, incomeTaxScale);
        String scaleLabel = (incomeTaxScale.getName() != null && !incomeTaxScale.getName().isBlank())
                ? incomeTaxScale.getName()
                : "прогрессивная шкала";
        String taxDescription = "Подоходный налог (" + scaleLabel + ")";
        return buildResult(gross, tax, taxDescription, socialRate);
    }

    private StatutoryResult buildResult(
            Money gross,
            Money tax,
            String taxDescription,
            StatutoryRate socialRate
    ) {
        List<StatutoryLine> lines = new ArrayList<>();

        if (!tax.isZero()) {
            lines.add(new StatutoryLine("INCOME_TAX", taxDescription, tax));
        }

        if (socialRate != null) {
            Money social = socialPolicy.calculate(gross, socialRate);
            if (!social.isZero()) {
                String socialPercents = socialRate.getRate().value().stripTrailingZeros().toPlainString() + "%";
                lines.add(new StatutoryLine("SOCIAL_EMPLOYEE", "ФСЗН Взнос работника (" + socialPercents + ")", social));
            }
            return new StatutoryResult(tax, social, lines);
        }

        return new StatutoryResult(tax, Money.zero(gross.currency()), lines);
    }
}
