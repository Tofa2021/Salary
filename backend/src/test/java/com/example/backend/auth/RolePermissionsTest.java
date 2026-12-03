package com.example.backend.auth;

import com.example.backend.auth.domain.model.RolePermissions;
import com.example.backend.auth.domain.model.UserRole;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

public class RolePermissionsTest {
    @Test
    void everyRole_HasPermissions_DoesNotThrow() {
        for (UserRole role : UserRole.values()) {
            assertThatCode(() -> RolePermissions.of(role)).doesNotThrowAnyException();
            assertThat(RolePermissions.of(role)).isNotNull();
        }
    }

    @Test
    void timekeeper_CanViewAndEditTimesheets() {
        assertThat(RolePermissions.of(UserRole.TIMEKEEPER))
                .contains("timesheet.view", "timesheet.edit", "employee.view");
    }

    @Test
    void accountant_CanEditRates_AndCalculatePayroll() {
        assertThat(RolePermissions.of(UserRole.ACCOUNTANT))
                .contains("rate.edit", "payroll.calculate", "payroll.view");
    }

    @Test
    void viewer_HasOnlyOwnPayslip() {
        assertThat(RolePermissions.of(UserRole.VIEWER)).containsExactly("payslip.view.own");
    }

    @Test
    void nullRole_ReturnsEmptySet() {
        assertThat(RolePermissions.of(null)).isEmpty();
    }
}
