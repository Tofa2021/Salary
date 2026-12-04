package com.example.backend.payroll.domain.base.policy;

import com.example.backend.payroll.domain.base.model.BasePayInput;
import com.example.backend.payroll.domain.base.model.BasePayResult;
import com.example.backend.shared.model.PaymentSystem;

public interface BasePayPolicy {
    PaymentSystem supportedSystem();

    BasePayResult calculate(BasePayInput input);
}
