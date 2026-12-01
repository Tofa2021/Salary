package com.example.backend.payroll.api.dto.bonusrule;

import com.example.backend.payroll.domain.accrual.model.BonusPeriodicity;
import com.example.backend.payroll.domain.accrual.model.BonusType;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;

import java.math.BigDecimal;

public record CreateBonusRuleCommand(
        String name,
        BonusType type,
        BonusPeriodicity periodicity,
        Percentage percentage,
        Money fixedAmount,
        BigDecimal ratePerUnit,
        Long contractId,
        Long positionId,
        DateRange validPeriod
) {
}
