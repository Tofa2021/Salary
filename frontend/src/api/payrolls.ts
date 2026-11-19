import api from './client';
import { Money } from '../types/moneys';
import { Period } from '../types/period';

export type PayrollStatus = 'CALCULATED' | 'APPROVED' | 'CANCELLED';

export interface PayrollResult {
    id: number;
    employeeId: number;
    period: Period;
    status: PayrollStatus;
    base: Money;
    gross: Money;
    tax: Money;
    socialEmployee: Money;
    deductions: Money[];
    net: Money;
    employerContributions: Money;
    employerCost: Money;
    calculatedAt: string;
    approvedAt: string | null;
    approvedBy: number | null;
}

export interface CalculatePayrollRequest {
    employeeId: number;
    month: number;
    year: number;
}

const BASE = '/payrolls';

export const payrollsApi = {
    calculate: (body: CalculatePayrollRequest) =>
        api.post<PayrollResult>(BASE, body).then((r) => r.data),

    get: (id: number) => api.get<PayrollResult>(`${BASE}/${id}`).then((r) => r.data),

    listByPeriod: (year: number, month: number) =>
        api.get<PayrollResult[]>(BASE, { params: { year, month } }).then((r) => r.data),

    approve: (id: number) => api.post<PayrollResult>(`${BASE}/${id}/approve`).then((r) => r.data),

    cancel: (id: number) => api.post<PayrollResult>(`${BASE}/${id}/cancel`).then((r) => r.data),

    recalculate: (id: number) =>
        api.post<PayrollResult>(`${BASE}/${id}/recalculate`).then((r) => r.data),
};
