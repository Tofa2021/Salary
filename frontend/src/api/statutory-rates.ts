import api from './client';
import { PageQuery, PageResult } from '../types/common';
import { DateRange } from '../types/date-range';

export type StatutoryRateCode = 'INCOME_TAX' | 'SOCIAL_EMPLOYEE';

export interface StatutoryRateResult {
    id: number;
    code: StatutoryRateCode | string;
    rate: number;
    threshold: number | null;
    currency: string | null;
    validPeriod: DateRange;
}

export interface CreateStatutoryRateRequest {
    code: string;
    rate: number;
    threshold?: number | null;
    currency?: string | null;
    validPeriod: DateRange;
}

export interface ChangeStatutoryRateRequest {
    rate: number;
    threshold?: number | null;
    currency?: string | null;
}

export interface ChangeStatutoryRatePeriodRequest {
    validPeriod: DateRange;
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
