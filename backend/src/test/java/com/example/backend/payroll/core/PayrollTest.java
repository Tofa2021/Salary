package com.example.backend.payroll.core;

import com.example.backend.payroll.domain.core.exception.InvalidPayrollException;
import com.example.backend.payroll.domain.core.exception.InvalidPayrollStatusException;
import com.example.backend.payroll.domain.core.model.Payroll;
import com.example.backend.payroll.domain.core.model.PayrollLine;
import com.example.backend.payroll.domain.core.model.PayrollLineType;
import com.example.backend.payroll.domain.core.model.PayrollStatus;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Currency;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PayrollTest {
    private static final Currency BYN = Currency.getInstance("BYN");
    private static final Currency USD = Currency.getInstance("USD");
    private static final Long CONTRACT_ID = 100L;
    private static final Long EMPLOYEE_ID = 42L;
    private static final Long APPROVER_ID = 99L;
    private static final DateRange PERIOD = new DateRange(
            LocalDate.of(2026, 10, 1),
            LocalDate.of(2026, 10, 31)
    );
    private static final LocalDateTime CALC_TIME = LocalDateTime.of(2026, 11, 1, 10, 0);
    private static final LocalDateTime APPROVE_TIME = LocalDateTime.of(2026, 11, 2, 14, 30);
    private static final LocalDateTime PAID_TIME = LocalDateTime.of(2026, 11, 5, 9, 0);

    private static Money money(String amount) {
        return Money.of(new BigDecimal(amount), BYN);
    }

    private static PayrollLine line(PayrollLineType type, String code, String amount) {
        return new PayrollLine(type, code, "Line " + code, money(amount));
    }

    private static Payroll createDraft() {
        return Payroll.createDraft(CONTRACT_ID, EMPLOYEE_ID, PERIOD, BYN);
    }

    private static Payroll createCalculated() {
        Payroll payroll = createDraft();
        payroll.replaceLines(
                List.of(
                        line(PayrollLineType.BASE, "BASE", "2000.00"),
                        line(PayrollLineType.BONUS, "BONUS", "500.00"),
                        line(PayrollLineType.STATUTORY_WITHHOLDING, "INCOME_TAX", "325.00"),
                        line(PayrollLineType.STATUTORY_WITHHOLDING, "SOCIAL_EMP", "25.00"),
                        line(PayrollLineType.EMPLOYER_CONTRIBUTION, "EMPLOYER_SOC", "850.00")
                ),
                CALC_TIME
        );
        return payroll;
    }

    @Nested
    class Creation {

        @Test
        void createsDraft() {
            Payroll payroll = Payroll.createDraft(CONTRACT_ID, EMPLOYEE_ID, PERIOD, BYN);

            assertThat(payroll.getId()).isNull();
            assertThat(payroll.getContractId()).isEqualTo(CONTRACT_ID);
            assertThat(payroll.getEmployeeId()).isEqualTo(EMPLOYEE_ID);
            assertThat(payroll.getPeriod()).isEqualTo(PERIOD);
            assertThat(payroll.getCurrency()).isEqualTo(BYN);
            assertThat(payroll.getStatus()).isEqualTo(PayrollStatus.DRAFT);
            assertThat(payroll.getLines()).isEmpty();
            assertThat(payroll.getGross()).isEqualTo(money("0.00"));
            assertThat(payroll.getWithholdings()).isEqualTo(money("0.00"));
            assertThat(payroll.getNet()).isEqualTo(money("0.00"));
            assertThat(payroll.getEmployerCost()).isEqualTo(money("0.00"));
            assertThat(payroll.getCalculatedAt()).isNull();
            assertThat(payroll.getApprovedAt()).isNull();
            assertThat(payroll.getApprovedBy()).isNull();
            assertThat(payroll.getPaidAt()).isNull();
        }

        @Test
        void rejectsNullArguments() {
            assertThatThrownBy(() -> Payroll.createDraft(null, EMPLOYEE_ID, PERIOD, BYN))
                    .isInstanceOf(InvalidPayrollException.class);
            assertThatThrownBy(() -> Payroll.createDraft(CONTRACT_ID, null, PERIOD, BYN))
                    .isInstanceOf(InvalidPayrollException.class);
            assertThatThrownBy(() -> Payroll.createDraft(CONTRACT_ID, EMPLOYEE_ID, null, BYN))
                    .isInstanceOf(InvalidPayrollException.class);
            assertThatThrownBy(() -> Payroll.createDraft(CONTRACT_ID, EMPLOYEE_ID, PERIOD, null))
                    .isInstanceOf(InvalidPayrollException.class);
        }

        @Test
        void rehydratesExistingPayroll() {
            PayrollLine bonusLine = line(PayrollLineType.BONUS, "BONUS", "200.00");
            PayrollLine baseLine = line(PayrollLineType.BASE, "BASE", "1000.00");
            PayrollLine taxLine = line(PayrollLineType.STATUTORY_WITHHOLDING, "TAX", "168.00");
            PayrollLine contribLine = line(PayrollLineType.EMPLOYER_CONTRIBUTION, "SOC_ER", "408.00");
            List<PayrollLine> sourceList = new ArrayList<>(List.of(baseLine, bonusLine, taxLine, contribLine));

            Payroll payroll = Payroll.rehydrate(
                    10L,
                    CONTRACT_ID,
                    EMPLOYEE_ID,
                    PERIOD,
                    BYN,
                    PayrollStatus.APPROVED,
                    sourceList,
                    CALC_TIME,
                    APPROVE_TIME,
                    APPROVER_ID,
                    null
            );

            sourceList.clear();

            assertThat(payroll.getId()).isEqualTo(10L);
            assertThat(payroll.getContractId()).isEqualTo(CONTRACT_ID);
            assertThat(payroll.getStatus()).isEqualTo(PayrollStatus.APPROVED);
            assertThat(payroll.getGross()).isEqualTo(money("1200.00"));
            assertThat(payroll.getWithholdings()).isEqualTo(money("168.00"));
            assertThat(payroll.getNet()).isEqualTo(money("1032.00"));
            assertThat(payroll.getEmployerCost()).isEqualTo(money("1608.00"));
            assertThat(payroll.getLines()).containsExactly(baseLine, bonusLine, taxLine, contribLine);
            assertThat(payroll.getApprovedBy()).isEqualTo(APPROVER_ID);
            assertThat(payroll.getApprovedAt()).isEqualTo(APPROVE_TIME);
        }
    }

    @Nested
    class ReplaceLines {

        @Test
        void replacesLinesAndRecalculatesTotals() {
            Payroll payroll = createDraft();
            List<PayrollLine> lines = new ArrayList<>(List.of(
                    line(PayrollLineType.BASE, "BASE", "2000.00"),
                    line(PayrollLineType.OVERTIME, "OVERTIME", "300.00"),
                    line(PayrollLineType.NIGHT, "NIGHT", "100.00"),
                    line(PayrollLineType.HOLIDAY, "HOLIDAY", "100.00"),
                    line(PayrollLineType.STATUTORY_WITHHOLDING, "TAX", "325.00"),
                    line(PayrollLineType.DEDUCTION, "ALIMONY", "500.00"),
                    line(PayrollLineType.EMPLOYER_CONTRIBUTION, "ER_SOC", "850.00")
            ));

            payroll.replaceLines(lines, CALC_TIME);
            lines.clear();

            assertThat(payroll.getStatus()).isEqualTo(PayrollStatus.CALCULATED);
            assertThat(payroll.getGross()).isEqualTo(money("2500.00"));
            assertThat(payroll.getWithholdings()).isEqualTo(money("825.00"));
            assertThat(payroll.getNet()).isEqualTo(money("1675.00"));
            assertThat(payroll.getEmployerCost()).isEqualTo(money("3350.00"));
            assertThat(payroll.getCalculatedAt()).isEqualTo(CALC_TIME);
            assertThat(payroll.getLines()).hasSize(7);
        }

        @Test
        void allowsRecalculation() {
            Payroll payroll = createCalculated();
            LocalDateTime secondCalcTime = CALC_TIME.plusHours(2);

            payroll.replaceLines(
                    List.of(
                            line(PayrollLineType.BASE, "BASE", "2600.00"),
                            line(PayrollLineType.STATUTORY_WITHHOLDING, "TAX", "364.00"),
                            line(PayrollLineType.EMPLOYER_CONTRIBUTION, "ER_SOC", "884.00")
                    ),
                    secondCalcTime
            );

            assertThat(payroll.getStatus()).isEqualTo(PayrollStatus.CALCULATED);
            assertThat(payroll.getGross()).isEqualTo(money("2600.00"));
            assertThat(payroll.getWithholdings()).isEqualTo(money("364.00"));
            assertThat(payroll.getNet()).isEqualTo(money("2236.00"));
            assertThat(payroll.getEmployerCost()).isEqualTo(money("3484.00"));
            assertThat(payroll.getCalculatedAt()).isEqualTo(secondCalcTime);
        }

        @Test
        void floorsNetAtZeroWhenWithholdingsExceedGross() {
            Payroll payroll = createDraft();
            payroll.replaceLines(
                    List.of(
                            line(PayrollLineType.BASE, "BASE", "1000.00"),
                            line(PayrollLineType.STATUTORY_WITHHOLDING, "TAX", "130.00"),
                            line(PayrollLineType.DEDUCTION, "DEBT", "900.00")
                    ),
                    CALC_TIME
            );

            assertThat(payroll.getGross()).isEqualTo(money("1000.00"));
            assertThat(payroll.getWithholdings()).isEqualTo(money("1030.00"));
            assertThat(payroll.getNet()).isEqualTo(money("0.00"));
        }

        @Test
        void rejectsLineWithMismatchedCurrency() {
            Payroll payroll = createDraft();
            PayrollLine usdLine = new PayrollLine(
                    PayrollLineType.BONUS,
                    "BONUS",
                    "USD bonus",
                    Money.of(new BigDecimal("100.00"), USD)
            );

            assertThatThrownBy(() -> payroll.replaceLines(List.of(usdLine), CALC_TIME))
                    .isInstanceOf(InvalidPayrollException.class);
        }

        @Test
        void rejectsNullCalculatedAt() {
            Payroll payroll = createDraft();

            assertThatThrownBy(() -> payroll.replaceLines(List.of(), null))
                    .isInstanceOf(InvalidPayrollException.class);
        }

        @Test
        void forbidsCalculationOnNonMutableStates() {
            Payroll approved = createCalculated();
            approved.approve(APPROVER_ID, APPROVE_TIME);
            assertThatThrownBy(() -> approved.replaceLines(List.of(), CALC_TIME))
                    .isInstanceOf(InvalidPayrollStatusException.class);

            Payroll cancelled = createDraft();
            cancelled.cancel();
            assertThatThrownBy(() -> cancelled.replaceLines(List.of(), CALC_TIME))
                    .isInstanceOf(InvalidPayrollStatusException.class);
        }
    }

    @Nested
    class ApprovalAndPayment {

        @Test
        void approvesCalculatedPayrollAndMarksPaid() {
            Payroll payroll = createCalculated();
            payroll.approve(APPROVER_ID, APPROVE_TIME);

            assertThat(payroll.getStatus()).isEqualTo(PayrollStatus.APPROVED);
            assertThat(payroll.getApprovedBy()).isEqualTo(APPROVER_ID);
            assertThat(payroll.getApprovedAt()).isEqualTo(APPROVE_TIME);

            payroll.markPaid(PAID_TIME);

            assertThat(payroll.getStatus()).isEqualTo(PayrollStatus.PAID);
            assertThat(payroll.getPaidAt()).isEqualTo(PAID_TIME);
        }

        @Test
        void rejectsApprovalFromNonCalculatedStatuses() {
            Payroll draft = createDraft();
            assertThatThrownBy(() -> draft.approve(APPROVER_ID, APPROVE_TIME))
                    .isInstanceOf(InvalidPayrollStatusException.class);

            Payroll approved = createCalculated();
            approved.approve(APPROVER_ID, APPROVE_TIME);
            assertThatThrownBy(() -> approved.approve(APPROVER_ID, APPROVE_TIME.plusMinutes(5)))
                    .isInstanceOf(InvalidPayrollStatusException.class);

            Payroll cancelled = createCalculated();
            cancelled.cancel();
            assertThatThrownBy(() -> cancelled.approve(APPROVER_ID, APPROVE_TIME))
                    .isInstanceOf(InvalidPayrollStatusException.class);
        }

        @Test
        void rejectsNullApprovalArguments() {
            Payroll payroll = createCalculated();

            assertThatThrownBy(() -> payroll.approve(null, APPROVE_TIME))
                    .isInstanceOf(InvalidPayrollException.class);
            assertThatThrownBy(() -> payroll.approve(APPROVER_ID, null))
                    .isInstanceOf(InvalidPayrollException.class);
        }
    }

    @Nested
    class Cancellation {

        @Test
        void cancelsDraftCalculatedAndApproved() {
            Payroll draft = createDraft();
            draft.cancel();
            assertThat(draft.getStatus()).isEqualTo(PayrollStatus.CANCELLED);

            Payroll calculated = createCalculated();
            calculated.cancel();
            assertThat(calculated.getStatus()).isEqualTo(PayrollStatus.CANCELLED);

            Payroll approved = createCalculated();
            approved.approve(APPROVER_ID, APPROVE_TIME);
            approved.cancel();
            assertThat(approved.getStatus()).isEqualTo(PayrollStatus.CANCELLED);
        }

        @Test
        void rejectsCancellingPaidPayroll() {
            Payroll payroll = createCalculated();
            payroll.approve(APPROVER_ID, APPROVE_TIME);
            payroll.markPaid(PAID_TIME);

            assertThatThrownBy(payroll::cancel)
                    .isInstanceOf(InvalidPayrollStatusException.class);
        }
    }
}
