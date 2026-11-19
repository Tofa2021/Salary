import api from './client';
import { PageQuery, PageResult } from '../types/common';
import { Money } from '../types/moneys';
import { DateRange } from '../types/date-range';

export interface StatutoryRateResult {
    id: number;
    code: string;
    rate: Money;
    threshold: Money | null;
    validPeriod: DateRange;
}

export interface CreateStatutoryRateCommand {
    code: string;
    rate: Money;
    threshold?: Money | null;
    validPeriod: DateRange;
}

export interface ChangeStatutoryRateCommand {
    rate: Money;
    threshold?: Money | null;
}

export interface ChangeStatutoryRatePeriodCommand {
    validPeriod: DateRange;
}

const BASE = '/statutory-rates';

export const statutoryRatesApi = {
    create: (body: CreateStatutoryRateCommand) =>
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

    changeRate: (id: number, body: ChangeStatutoryRateCommand) =>
        api.patch<StatutoryRateResult>(`${BASE}/${id}/rate`, body).then((r) => r.data),

    changePeriod: (id: number, body: ChangeStatutoryRatePeriodCommand) =>
        api.patch<StatutoryRateResult>(`${BASE}/${id}/period`, body).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
