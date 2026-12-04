import api from './client';
import { PageQuery, PageResult } from '../types/common';

export type StatutoryRateCode = 'INCOME_TAX' | 'SOCIAL_EMPLOYEE';

export interface MoneyPayload {
    amount: number;
    currency: string;
}

export interface StatutoryRateResult {
    id: number;
    code: StatutoryRateCode | string;
    rate: number;
    threshold?: MoneyPayload | null;
    from: string | null;
    to: string | null;
}

export interface CreateStatutoryRateRequest {
    code: string;
    rate: number;
    threshold: MoneyPayload | null;
    validPeriodStart: string;
    validPeriodEnd: string | null;
}

export interface ChangeStatutoryRateRequest {
    rate: number;
    threshold?: MoneyPayload | null;
}

export interface ChangeStatutoryRatePeriodRequest {
    validPeriodStart: string;
    validPeriodEnd: string | null;
}

const BASE = '/statutory-rates';

export const statutoryRatesApi = {
    create: (body: CreateStatutoryRateRequest) =>
        api.post<StatutoryRateResult>(BASE, body).then((r) => r.data),

    get: (id: number) => api.get<StatutoryRateResult>(`${BASE}/${id}`).then((r) => r.data),

    getActual: (code: string, date: string) =>
        api
            .get<StatutoryRateResult>(`${BASE}/actual`, { params: { code, date } })
            .then((r) => r.data),

    list: (code: string, params?: PageQuery) =>
        api
            .get<PageResult<StatutoryRateResult>>(BASE, { params: { code, ...params } })
            .then((r) => r.data),

    changeRate: (id: number, body: ChangeStatutoryRateRequest) =>
        api.patch<StatutoryRateResult>(`${BASE}/${id}/rate`, body).then((r) => r.data),

    changePeriod: (id: number, body: ChangeStatutoryRatePeriodRequest) =>
        api.patch<StatutoryRateResult>(`${BASE}/${id}/period`, body).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
