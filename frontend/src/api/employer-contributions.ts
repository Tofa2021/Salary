import api from './client';
import { PageQuery, PageResult } from '../types/common';
import { DateRange } from '../types/date-range';

export interface EmployerContributionResult {
    id: number;
    code: string;
    rate: number;
    validPeriod: DateRange;
}

export interface CreateEmployerContributionRequest {
    code: string;
    rate: number;
    validPeriod: DateRange;
}

export interface ChangeEmployerContributionRateRequest {
    rate: number;
}

export interface ChangeEmployerContributionPeriodRequest {
    validPeriod: DateRange;
}

const BASE = '/employer-contributions';

export const employerContributionsApi = {
    create: (body: CreateEmployerContributionRequest) =>
        api.post<EmployerContributionResult>(BASE, body).then((r) => r.data),

    get: (id: number) => api.get<EmployerContributionResult>(`${BASE}/${id}`).then((r) => r.data),

    list: (code?: string, params?: PageQuery) =>
        api
            .get<PageResult<EmployerContributionResult>>(BASE, {
                params: { ...(code ? { code } : {}), ...params },
            })
            .then((r) => r.data),

    changeRate: (id: number, body: ChangeEmployerContributionRateRequest) =>
        api.patch<EmployerContributionResult>(`${BASE}/${id}/rate`, body).then((r) => r.data),

    changePeriod: (id: number, body: ChangeEmployerContributionPeriodRequest) =>
        api.patch<EmployerContributionResult>(`${BASE}/${id}/period`, body).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
