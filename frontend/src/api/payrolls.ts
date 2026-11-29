import api from './client';
import { Money } from '../types/moneys';

export type PayrollStatus = 'DRAFT' | 'CALCULATED' | 'APPROVED' | 'CANCELLED';

export interface PayrollDeductionItem {
    id?: number;
    type?: string;
    description?: string;
    amount: number | Money;
}

export interface PayrollResult {
    id: number;
    employeeId: number;
    year: number;
    month: number;
    status: PayrollStatus;
    base: number;
    gross: number;
    tax: number;
    socialEmployee: number;
    deductions: PayrollDeductionItem[];
    net: number;
    employerContributions: number;
    employerCost: number;
    calculatedAt: string;
    approvedAt: string | null;
    approvedBy: number | null;
}

export interface CalculatePayrollCommand {
    employeeId: number;
    year: number;
    month: number;
}

const BASE = '/payrolls';

export const payrollsApi = {
    list: (params: { year: number; month: number }) =>
        api.get<PayrollResult[]>(BASE, { params }).then((r) => r.data),

    get: (id: number) => api.get<PayrollResult>(`${BASE}/${id}`).then((r) => r.data),

    calculate: (body: CalculatePayrollCommand) =>
        api.post<PayrollResult>(`${BASE}`, body).then((r) => r.data),

    recalculate: (id: number) =>
        api.post<PayrollResult>(`${BASE}/${id}/recalculate`).then((r) => r.data),

    approve: (id: number) => api.post<PayrollResult>(`${BASE}/${id}/approve`).then((r) => r.data),

    cancel: (id: number) => api.post<PayrollResult>(`${BASE}/${id}/cancel`).then((r) => r.data),
};
