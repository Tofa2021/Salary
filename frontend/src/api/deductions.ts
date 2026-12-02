import api from './client';
import { PageQuery, PageResult } from '../types/common';
import { DateRange } from '../types/date-range';

export type DeductionType = 'ALIMONY' | 'UNION' | 'COURT' | 'INSURANCE' | 'CHARITY';
export type DeductionBase = 'GROSS' | 'GROSS_MINUS_TAX';

export interface MoneyPayload {
    amount: number;
    currency: string;
}

export interface DeductionResult {
    id: number;
    contractId: number;
    type: DeductionType;
    description: string;
    percentage: number | null;
    fixedAmount: number | null;
    currency: string | null;
    base: DeductionBase | null;
    from: string | null;
    to: string | null;
}

export interface CreateDeductionRequest {
    contractId: number;
    type: DeductionType;
    description: string;
    percentage?: number | null;
    fixedAmount?: number | null;
    deductionBase?: DeductionBase | null;
    validPeriodStart: string;
    validPeriodEnd: string | null;
}

export interface ChangeDeductionValueRequest {
    type: DeductionType;
    description: string;
    percentage?: number | null;
    fixedAmount?: number | null;
    deductionBase?: DeductionBase | null;
}

export interface ChangeDeductionPeriodRequest {
    validPeriodStart: string;
    validPeriodEnd: string | null;
}

const BASE = '/deductions';

export const deductionsApi = {
    create: (body: CreateDeductionRequest) =>
        api.post<DeductionResult>(BASE, body).then((r) => r.data),

    get: (id: number) => api.get<DeductionResult>(`${BASE}/${id}`).then((r) => r.data),

    list: (params?: PageQuery) =>
        api.get<PageResult<DeductionResult>>(BASE, { params }).then((r) => r.data),

    listByContract: (contractId: number, params?: PageQuery) =>
        api
            .get<PageResult<DeductionResult>>(`${BASE}/contract/${contractId}`, { params })
            .then((r) => r.data),

    changeValue: (id: number, body: ChangeDeductionValueRequest) =>
        api.patch<DeductionResult>(`${BASE}/${id}/value`, body).then((r) => r.data),

    changePeriod: (id: number, body: ChangeDeductionPeriodRequest) =>
        api.patch<DeductionResult>(`${BASE}/${id}/period`, body).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
