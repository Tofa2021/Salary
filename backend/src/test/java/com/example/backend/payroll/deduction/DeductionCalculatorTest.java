package com.example.backend.payroll.deduction;

import com.example.backend.payroll.domain.deduction.model.Deduction;
import com.example.backend.payroll.domain.deduction.model.DeductionLine;
import com.example.backend.payroll.domain.deduction.model.DeductionSummary;
import com.example.backend.payroll.domain.deduction.model.DeductionType;
import com.example.backend.payroll.domain.deduction.policy.DeductionPolicy;
import com.example.backend.payroll.domain.deduction.service.DeductionCalculator;
import com.example.backend.payroll.domain.shared.model.Money;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Currency;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DeductionCalculatorTest {

    private static final Currency BYN = Currency.getInstance("BYN");

    @Mock
    private DeductionPolicy deductionPolicy;

    @InjectMocks
    private DeductionCalculator deductionCalculator;

    private static Money money(String amount) {
        return Money.of(new BigDecimal(amount), BYN);
    }

    @Test
    void delegatesToPolicy() {
        Money gross = money("3000.00");
        Money tax = money("390.00");
        List<Deduction> deductions = List.of(mock(Deduction.class));
        LocalDate date = LocalDate.of(2026, 10, 31);
        DeductionSummary expected = new DeductionSummary(
                List.of(new DeductionLine(DeductionType.UNION, "UNION", "Union fee", money("30.00"))),
                money("30.00")
        );

        when(deductionPolicy.calculate(gross, tax, deductions, date)).thenReturn(expected);

        DeductionSummary actual = deductionCalculator.calculate(gross, tax, deductions, date);

        assertThat(actual).isEqualTo(expected);
        verify(deductionPolicy).calculate(gross, tax, deductions, date);
    }
}
