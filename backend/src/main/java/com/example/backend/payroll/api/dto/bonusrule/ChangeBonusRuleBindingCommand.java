package com.example.backend.payroll.api.dto.bonusrule;

public record ChangeBonusRuleBindingCommand(
        Long contractId,
        Long positionId
) {
    public ChangeBonusRuleBindingCommand {
        if (contractId == null && positionId == null) {
            throw new IllegalArgumentException("contractId or positionId is required");
        }
    }
}
