package com.example.backend.payroll.domain.base.policy;

import com.example.backend.payroll.domain.base.exception.InvalidBasePayException;
import com.example.backend.payroll.domain.base.model.BasePayInput;
import com.example.backend.payroll.domain.base.model.BasePayResult;
import com.example.backend.shared.model.PaymentSystem;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;

public class BasePayResolver {
    private final Map<PaymentSystem, BasePayPolicy> policies = new EnumMap<>(PaymentSystem.class);

    public BasePayResolver(List<BasePayPolicy> policyList) {
        if (policyList == null || policyList.isEmpty()) {
            throw new InvalidBasePayException("at least one BasePayPolicy is required");
        }
        for (BasePayPolicy policy : policyList) {
            policies.put(policy.supportedSystem(), policy);
        }
    }

    public BasePayResult resolve(BasePayInput input) {
        if (input == null) {
            throw new InvalidBasePayException("BasePayInput is required");
        }
        BasePayPolicy policy = policies.get(input.paymentSystem());
        if (policy == null) {
            throw new InvalidBasePayException("Unsupported paymentSystem: " + input.paymentSystem());
        }
        return policy.calculate(input);
    }
}
