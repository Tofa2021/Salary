package com.example.backend.payroll.net;

import com.example.backend.payroll.domain.deduction.model.DeductionLine;
import com.example.backend.payroll.domain.deduction.model.DeductionSummary;
import com.example.backend.payroll.domain.deduction.model.DeductionType;
import com.example.backend.payroll.domain.net.exception.InvalidNetException;
import com.example.backend.payroll.domain.net.model.NetResult;
import com.example.backend.payroll.domain.net.service.NetCalculator;
import com.example.backend.payroll.domain.shared.model.Money;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Currency;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class NetCalculatorTest {
    private static final Currency BYN = Currency.getInstance("BYN");
    private static final Currency USD = Currency.getInstance("USD");

    private NetCalculator calculator;

    private static Money money(String amount) {
        return Money.of(new BigDecimal(amount), BYN);
    }

    private static DeductionLine deductionLine(DeductionType type, String code, String amount) {
        return new DeductionLine(type, code, "Description for " + code, money(amount));
    }

    private static DeductionSummary summary(DeductionLine... lines) {
        List<DeductionLine> list = List.of(lines);
        Money total = list.stream()
                .map(DeductionLine::amount)
                .reduce(money("0.00"), Money::add);
        return new DeductionSummary(list, total);
    }

    @BeforeEach
    void setUp() {
        calculator = new NetCalculator();
    }

    @Nested
    class StandardCalculation {

        @Test
        void calculatesNetWithAllWithholdings() {
            Money gross = money("2500.00");
            Money tax = money("325.00");
            Money socialEmployee = money("25.00");
            DeductionSummary deductions = summary(
                    deductionLine(DeductionType.ALIMONY, "ALIMONY", "543.75"),
                    deductionLine(DeductionType.UNION, "UNION", "25.00")
            );

            NetResult result = calculator.calculate(gross, tax, socialEmployee, deductions);

            assertThat(result.totalWithholding()).isEqualTo(money("918.75"));
            assertThat(result.net()).isEqualTo(money("1581.25"));
        }

        @Test
        void handlesNullOrEmptyDeductions() {
            Money gross = money("2000.00");
            Money tax = money("260.00");
            Money socialEmployee = money("20.00");

            assertThat(calculator.calculate(gross, tax, socialEmployee, (DeductionSummary) null).net())
                    .isEqualTo(money("1720.00"));
            assertThat(calculator.calculate(gross, tax, socialEmployee, summary()).net())
                    .isEqualTo(money("1720.00"));
        }

        @Test
        void returnsGrossWhenNoWithholdings() {
            Money gross = money("1500.00");

            NetResult result = calculator.calculate(gross, money("0.00"), money("0.00"), summary());

            assertThat(result.totalWithholding()).isEqualTo(money("0.00"));
            assertThat(result.net()).isEqualTo(money("1500.00"));
        }

        @Test
        void returnsZeroWhenGrossIsZero() {
            Money zero = money("0.00");

            NetResult result = calculator.calculate(zero, zero, zero, summary());

            assertThat(result.totalWithholding()).isEqualTo(zero);
            assertThat(result.net()).isEqualTo(zero);
            assertThat(result.net().isZero()).isTrue();
        }
    }

    @Nested
    class WithholdingLimit {

        @Test
        void allowsDeductionsUpToFiftyPercentOfNetAfterTax() {
            Money gross = money("2000.00");
            Money tax = money("260.00");
            Money socialEmployee = money("20.00");
            DeductionSummary deductions = summary(deductionLine(DeductionType.ALIMONY, "ALIMONY", "860.00"));

            NetResult result = calculator.calculate(gross, tax, socialEmployee, deductions);

            assertThat(result.totalWithholding()).isEqualTo(money("1140.00"));
            assertThat(result.net()).isEqualTo(money("860.00"));
        }

        @Test
        void handlesHalfUpRoundingOnFiftyPercentBoundary() {
            Money gross = money("100.01");
            Money tax = money("13.00");
            Money socialEmployee = money("1.00");
            DeductionSummary validDeductions = summary(deductionLine(DeductionType.COURT, "COURT", "43.01"));

            NetResult result = calculator.calculate(gross, tax, socialEmployee, validDeductions);
            assertThat(result.net()).isEqualTo(money("43.00"));

            DeductionSummary exceedingDeductions = summary(deductionLine(DeductionType.COURT, "COURT", "43.02"));
            assertThatThrownBy(() -> calculator.calculate(gross, tax, socialEmployee, exceedingDeductions))
                    .isInstanceOf(InvalidNetException.class);
        }

        @Test
        void rejectsDeductionsExceedingFiftyPercentOfNetAfterTax() {
            Money gross = money("2000.00");
            Money tax = money("260.00");
            Money socialEmployee = money("20.00");
            DeductionSummary deductions = summary(deductionLine(DeductionType.ALIMONY, "ALIMONY", "860.01"));

            assertThatThrownBy(() -> calculator.calculate(gross, tax, socialEmployee, deductions))
                    .isInstanceOf(InvalidNetException.class);
        }

        @Test
        void rejectsWhenStatutoryWithholdingsExceedGross() {
            Money gross = money("1000.00");
            Money tax = money("900.00");
            Money socialEmployee = money("100.01");

            assertThatThrownBy(() -> calculator.calculate(gross, tax, socialEmployee, summary()))
                    .isInstanceOf(InvalidNetException.class);
        }
    }

    @Nested
    class Validation {

        @Test
        void rejectsNullRequiredArguments() {
            Money valid = money("100.00");

            assertThatThrownBy(() -> calculator.calculate(null, valid, valid, summary()))
                    .isInstanceOf(InvalidNetException.class);
            assertThatThrownBy(() -> calculator.calculate(valid, null, valid, summary()))
                    .isInstanceOf(InvalidNetException.class);
            assertThatThrownBy(() -> calculator.calculate(valid, valid, null, summary()))
                    .isInstanceOf(InvalidNetException.class);
        }

        @Test
        void rejectsNegativeTax() {
            Money gross = money("1000.00");
            Money negativeTax = money("-50.00");
            Money socialEmployee = money("0.00");

            assertThatThrownBy(() -> calculator.calculate(gross, negativeTax, socialEmployee, summary()))
                    .isInstanceOf(InvalidNetException.class);
        }

        @Test
        void rejectsCurrencyMismatch() {
            Money grossByn = money("1000.00");
            Money taxByn = money("130.00");
            Money socialByn = money("10.00");
            Money taxUsd = Money.of(new BigDecimal("130.00"), USD);
            Money socialUsd = Money.of(new BigDecimal("10.00"), USD);
            DeductionSummary usdDeductions = new DeductionSummary(
                    List.of(new DeductionLine(DeductionType.UNION, "UNION", "Union", Money.of(new BigDecimal("10.00"), USD))),
                    Money.of(new BigDecimal("10.00"), USD)
            );

            assertThatThrownBy(() -> calculator.calculate(grossByn, taxUsd, socialByn, summary()))
                    .isInstanceOf(InvalidNetException.class);
            assertThatThrownBy(() -> calculator.calculate(grossByn, taxByn, socialUsd, summary()))
                    .isInstanceOf(InvalidNetException.class);
            assertThatThrownBy(() -> calculator.calculate(grossByn, taxByn, socialByn, usdDeductions))
                    .isInstanceOf(InvalidNetException.class);
        }
    }
}
