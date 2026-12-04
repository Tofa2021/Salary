import api from './client';
import { PageQuery, PageResult } from '../types/common';

export interface EmployerContributionResult {
    id: number;
    code: string;
    rate: number;
    validPeriod?: { start?: string; end?: string | null; from?: string; to?: string | null };
    validFrom?: string | null;
    validTo?: string | null;
    from?: string | null;
    to?: string | null;
}

export interface CreateEmployerContributionRequest {
    code: string;
    rate: number;
    validFrom: string;
    validTo: string | null;
}

export interface ChangeEmployerContributionRateRequest {
    rate: number;
}

export interface ChangeEmployerContributionPeriodRequest {
    validPeriodStart: string;
    validPeriodEnd: string | null;
}

import { DateRange } from '../types/date-range';

export function extractContributionPeriod(r: EmployerContributionResult): DateRange {
    const from = r.validFrom ?? r.from ?? r.validPeriod?.start ?? r.validPeriod?.from ?? '';
    const to = r.validTo ?? r.to ?? r.validPeriod?.end ?? r.validPeriod?.to ?? null;
    return { from, to };
}

const BASE = '/employer-contributions';

export const employerContributionsApi = {
    create: (body: CreateEmployerContributionRequest) =>
        api.post<EmployerContributionResult>(BASE, body).then((r) => r.data),

    get: (id: number) => api.get<EmployerContributionResult>(`${BASE}/${id}`).then((r) => r.data),

    list: (params?: PageQuery) =>
        api.get<PageResult<EmployerContributionResult>>(BASE, { params }).then((r) => r.data),

    listActiveOnDate: (date: string) =>
        api
            .get<EmployerContributionResult[]>(`${BASE}/active`, { params: { date } })
            .then((r) => r.data),

    changeRate: (id: number, body: ChangeEmployerContributionRateRequest) =>
        api.patch<EmployerContributionResult>(`${BASE}/${id}/rate`, body).then((r) => r.data),

    changePeriod: (id: number, body: ChangeEmployerContributionPeriodRequest) =>
        api.patch<EmployerContributionResult>(`${BASE}/${id}/period`, body).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
