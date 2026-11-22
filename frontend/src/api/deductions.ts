import api from './client';
import { PageQuery, PageResult } from '../types/common';
import { DateRange } from '../types/date-range';

export type DeductionType = 'ALIMONY' | 'UNION' | 'COURT' | 'INSURANCE' | 'CHARITY';
export type DeductionBase = 'GROSS' | 'GROSS_MINUS_TAX';

export interface DeductionResult {
    id: number;
    employeeId: number;
    type: DeductionType;
    percentage: number | null;
    fixedAmount: number | null;
    currency: string | null;
    base: DeductionBase | null;
    description: string;
    validPeriod: DateRange;
}

export interface CreateDeductionRequest {
    employeeId: number;
    type: DeductionType;
    percentage?: number | null;
    fixedAmount?: number | null;
    currency?: string | null;
    base?: DeductionBase | null;
    description: string;
    validPeriod: DateRange;
}

export interface ChangeDeductionValueRequest {
    type: DeductionType;
    description: string;
    percentage?: number | null;
    fixedAmount?: number | null;
    currency?: string | null;
    base?: DeductionBase | null;
}

export interface ChangeDeductionPeriodRequest {
    validPeriod: DateRange;
}

const BASE = '/deductions';

export const deductionsApi = {
    create: (body: CreateDeductionRequest) =>
        api.post<DeductionResult>(BASE, body).then((r) => r.data),

    get: (id: number) => api.get<DeductionResult>(`${BASE}/${id}`).then((r) => r.data),

    list: (params?: PageQuery) =>
        api.get<PageResult<DeductionResult>>(BASE, { params }).then((r) => r.data),

    listByEmployee: (employeeId: number, params?: PageQuery) =>
        api
            .get<PageResult<DeductionResult>>(`${BASE}/employee/${employeeId}`, { params })
            .then((r) => r.data),

    changeValue: (id: number, body: ChangeDeductionValueRequest) =>
        api.patch<DeductionResult>(`${BASE}/${id}/value`, body).then((r) => r.data),

    changePeriod: (id: number, body: ChangeDeductionPeriodRequest) =>
        api.patch<DeductionResult>(`${BASE}/${id}/period`, body).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
