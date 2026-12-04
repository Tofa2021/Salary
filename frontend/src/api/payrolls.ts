import api from './client';

export type PayrollStatus = 'DRAFT' | 'CALCULATED' | 'APPROVED' | 'CANCELLED';

export type PayrollLineType =
    | 'BASE'
    | 'OVERTIME'
    | 'NIGHT'
    | 'HOLIDAY'
    | 'BONUS'
    | 'STATUTORY_WITHHOLDING'
    | 'DEDUCTION'
    | 'EMPLOYER_CONTRIBUTION';

export interface PayrollLineView {
    type: PayrollLineType | string;
    code: string;
    description: string;
    amount: number;
}

export interface PayrollResult {
    id: number;
    contractId: number;
    employeeId: number;
    periodStart: string;
    periodEnd: string;
    currency: string;
    status: PayrollStatus | string;
    gross: number;
    withholdings: number;
    net: number;
    employerCost: number;
    lines: PayrollLineView[];
    calculatedAt: string;
    approvedAt: string | null;
    approvedBy: number | null;
}

export interface CalculatePayrollCommand {
    contractId: number;
    year: number;
    month: number;
    unitsProduced?: number;
    salesAmount?: number;
}

const BASE = '/payrolls';

export const payrollsApi = {
    list: (params: { year: number; month: number }) =>
        api.get<PayrollResult[]>(BASE, { params }).then((r) => r.data),

    get: (id: number) => api.get<PayrollResult>(`${BASE}/${id}`).then((r) => r.data),

    calculate: (body: CalculatePayrollCommand) =>
        api.post<PayrollResult>(BASE, body).then((r) => r.data),

    recalculate: (id: number) =>
        api.post<PayrollResult>(`${BASE}/${id}/recalculate`).then((r) => r.data),

    approve: (id: number) => api.post<PayrollResult>(`${BASE}/${id}/approve`).then((r) => r.data),

    cancel: (id: number) => api.post<PayrollResult>(`${BASE}/${id}/cancel`).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
