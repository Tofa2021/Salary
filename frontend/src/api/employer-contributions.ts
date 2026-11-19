import api from './client';
import { PageQuery, PageResult } from '../types/common';
import { Money } from '../types/moneys';
import { DateRange } from '../types/date-range';

export interface EmployerContributionResult {
    id: number;
    code: string;
    rate: Money;
    validPeriod: DateRange;
}

export interface CreateEmployerContributionCommand {
    code: string;
    rate: Money;
    validPeriod: DateRange;
}

export interface ChangeEmployerContributionRateCommand {
    rate: Money;
}

export interface ChangeEmployerContributionPeriodCommand {
    validPeriod: DateRange;
}

const BASE = '/employer-contributions';

export const employerContributionsApi = {
    create: (body: CreateEmployerContributionCommand) =>
        api.post<EmployerContributionResult>(BASE, body).then((r) => r.data),

    get: (id: number) => api.get<EmployerContributionResult>(`${BASE}/${id}`).then((r) => r.data),

    getActive: (date: string) =>
        api
            .get<EmployerContributionResult[]>(`${BASE}/active`, { params: { date } })
            .then((r) => r.data),

    list: (params?: PageQuery) =>
        api.get<PageResult<EmployerContributionResult>>(BASE, { params }).then((r) => r.data),

    changeRate: (id: number, body: ChangeEmployerContributionRateCommand) =>
        api.patch<EmployerContributionResult>(`${BASE}/${id}/rate`, body).then((r) => r.data),

    changePeriod: (id: number, body: ChangeEmployerContributionPeriodCommand) =>
        api.patch<EmployerContributionResult>(`${BASE}/${id}/period`, body).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
