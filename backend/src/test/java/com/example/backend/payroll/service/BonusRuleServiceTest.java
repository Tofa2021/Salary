package com.example.backend.payroll.service;

import com.example.backend.payroll.api.dto.bonusrule.*;
import com.example.backend.payroll.application.service.BonusRuleService;
import com.example.backend.payroll.domain.accrual.exception.BonusRuleNotFoundException;
import com.example.backend.payroll.domain.accrual.model.BonusPeriodicity;
import com.example.backend.payroll.domain.accrual.model.BonusRule;
import com.example.backend.payroll.domain.accrual.model.BonusType;
import com.example.backend.payroll.domain.accrual.port.BonusRuleRepository;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Currency;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BonusRuleServiceTest {
    private static final Currency BYN = Currency.getInstance("BYN");
    private static final Long RULE_ID = 1L;
    private static final Long POSITION_ID = 10L;
    private static final Long CONTRACT_ID = 20L;
    private static final DateRange PERIOD = DateRange.of(
            LocalDate.of(2026, 1, 1),
            LocalDate.of(2026, 12, 31)
    );

    @Mock
    private BonusRuleRepository repository;

    private BonusRuleService service;

    private static Money money(String amount) {
        return Money.of(new BigDecimal(amount), BYN);
    }

    private static BonusRule existingPercentRule() {
        return BonusRule.rehydrate(
                RULE_ID,
                "Ежемесячная премия",
                BonusType.PERCENT_BASE,
                BonusPeriodicity.MONTHLY,
                null,
                Percentage.of(15),
                null,
                null,
                POSITION_ID,
                PERIOD.start(),
                PERIOD.end()
        );
    }

    @BeforeEach
    void setUp() {
        service = new BonusRuleService(repository);
    }

    @Test
    void createsBonusRule() {
        CreateBonusRuleCommand command = new CreateBonusRuleCommand(
                "Ежемесячная премия",
                BonusType.PERCENT_BASE,
                BonusPeriodicity.MONTHLY,
                Percentage.of(15),
                null,
                null,
                null,
                POSITION_ID,
                PERIOD
        );
        when(repository.save(any(BonusRule.class))).thenReturn(existingPercentRule());

        BonusRuleResult result = service.create(command);

        ArgumentCaptor<BonusRule> captor = ArgumentCaptor.forClass(BonusRule.class);
        verify(repository).save(captor.capture());

        BonusRule saved = captor.getValue();
        assertThat(saved.getName()).isEqualTo("Ежемесячная премия");
        assertThat(saved.getType()).isEqualTo(BonusType.PERCENT_BASE);
        assertThat(saved.getPeriodicity()).isEqualTo(BonusPeriodicity.MONTHLY);
        assertThat(saved.getPercentage()).isEqualTo(Percentage.of(15));
        assertThat(saved.getPositionId()).isEqualTo(POSITION_ID);
        assertThat(saved.getContractId()).isNull();
        assertThat(DateRange.of(saved.getValidFrom(), saved.getValidTo())).isEqualTo(PERIOD);

        assertThat(result.id()).isEqualTo(RULE_ID);
        assertThat(result.name()).isEqualTo("Ежемесячная премия");
        assertThat(result.type()).isEqualTo(BonusType.PERCENT_BASE.name());
        assertThat(result.periodicity()).isEqualTo(BonusPeriodicity.MONTHLY.name());
        assertThat(result.percentage()).isEqualTo(BigDecimal.valueOf(15));
    }

    @Test
    void getsBonusRuleById() {
        when(repository.findById(RULE_ID)).thenReturn(Optional.of(existingPercentRule()));

        BonusRuleResult result = service.getById(RULE_ID);

        assertThat(result.id()).isEqualTo(RULE_ID);
        assertThat(result.name()).isEqualTo("Ежемесячная премия");
        assertThat(result.positionId()).isEqualTo(POSITION_ID);
    }

    @Test
    void throwsWhenBonusRuleNotFound() {
        when(repository.findById(RULE_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getById(RULE_ID))
                .isInstanceOf(BonusRuleNotFoundException.class);
    }

    @Test
    void returnsPagedBonusRules() {
        PageRequest pageRequest = new PageRequest(0, 10);
        PageResult<BonusRule> page = new PageResult<>(List.of(existingPercentRule()), 1, 0, 10);
        when(repository.findAll(pageRequest)).thenReturn(page);

        PageResult<BonusRuleResult> result = service.getAll(pageRequest);

        assertThat(result.items()).hasSize(1);
        assertThat(result.items().getFirst().id()).isEqualTo(RULE_ID);
        assertThat(result.totalElements()).isEqualTo(POSITION_ID);
    }

    @Test
    void changesBindingFromPositionToEmployee() {
        BonusRule rule = existingPercentRule();
        when(repository.findById(RULE_ID)).thenReturn(Optional.of(rule));
        when(repository.save(rule)).thenReturn(rule);

        BonusRuleResult result = service.changeBinding(
                RULE_ID,
                new ChangeBonusRuleBindingCommand(CONTRACT_ID, null)
        );

        assertThat(result.contractId()).isEqualTo(CONTRACT_ID);
        assertThat(result.positionId()).isNull();
        verify(repository).save(rule);
    }

    @Test
    void changesValueFromPercentToFixed() {
        BonusRule rule = existingPercentRule();
        when(repository.findById(RULE_ID)).thenReturn(Optional.of(rule));
        when(repository.save(rule)).thenReturn(rule);

        BonusRuleResult result = service.changeValue(
                RULE_ID,
                new ChangeBonusRuleValueCommand(BonusType.FIXED, null, money("500.00"), null)
        );

        assertThat(result.type()).isEqualTo(BonusType.FIXED.name());
        assertThat(result.fixedAmount()).isEqualTo(new BigDecimal("500.00"));
        assertThat(result.percentage()).isNull();
        verify(repository).save(rule);
    }

    @Test
    void changesValidPeriod() {
        BonusRule rule = existingPercentRule();
        DateRange newPeriod = DateRange.of(
                LocalDate.of(2026, 6, 1),
                LocalDate.of(2026, 12, 31)
        );
        when(repository.findById(RULE_ID)).thenReturn(Optional.of(rule));
        when(repository.save(rule)).thenReturn(rule);

        BonusRuleResult result = service.changePeriod(
                RULE_ID,
                new ChangeBonusRulePeriodCommand(newPeriod)
        );

        assertThat(result.from()).isEqualTo(newPeriod.start());
        assertThat(result.to()).isEqualTo(newPeriod.end());
        verify(repository).save(rule);
    }

    @Test
    void deletesBonusRule() {
        BonusRule rule = existingPercentRule();
        when(repository.findById(RULE_ID)).thenReturn(Optional.of(rule));

        service.delete(RULE_ID);

        verify(repository).delete(rule);
    }
}
