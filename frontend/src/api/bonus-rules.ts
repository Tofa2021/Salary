import api from './client';
import { PageQuery, PageResult } from '../types/common';
import { DateRange } from '../types/date-range';

export type BonusType = 'FIXED' | 'PERCENT_BASE' | 'PER_UNIT' | 'PERCENT_SALES';
export type BonusPeriodicity = 'MONTHLY' | 'QUARTERLY' | 'ANNUAL' | 'ONE_TIME';

export interface MoneyPayload {
    amount: number;
    currency: string;
}

export interface BonusRuleResult {
    id: number;
    name: string;
    contractId: number | null;
    positionId: number | null;
    type: BonusType;
    periodicity: BonusPeriodicity;
    percentage: number | null;
    fixedAmount: number | null;
    currency?: string | null;
    ratePerUnit: number | null;
    from: string | null;
    to: string | null;
}

export interface CreateBonusRuleRequest {
    name: string;
    type: BonusType;
    periodicity: BonusPeriodicity;
    percentage?: number | null;
    fixedAmount?: MoneyPayload | null;
    ratePerUnit?: number | null;
    contractId?: number | null;
    positionId?: number | null;
    validPeriodStart: string;
    validPeriodEnd: string | null;
}

export interface ChangeBonusRuleValueRequest {
    type: BonusType;
    percentage?: number | null;
    fixedAmount?: MoneyPayload | null;
    ratePerUnit?: number | null;
}

export interface ChangeBonusRuleBindingRequest {
    contractId?: number | null;
    positionId?: number | null;
}

export interface ChangeBonusRulePeriodRequest {
    validPeriod: DateRange;
}

const BASE = '/bonus-rules';

export const bonusRulesApi = {
    create: (body: CreateBonusRuleRequest) =>
        api.post<BonusRuleResult>(BASE, body).then((r) => r.data),

    get: (id: number) => api.get<BonusRuleResult>(`${BASE}/${id}`).then((r) => r.data),

    list: (params?: PageQuery) =>
        api.get<PageResult<BonusRuleResult>>(BASE, { params }).then((r) => r.data),

    changeValue: (id: number, body: ChangeBonusRuleValueRequest) =>
        api.patch<BonusRuleResult>(`${BASE}/${id}/value`, body).then((r) => r.data),

    changeBinding: (id: number, body: ChangeBonusRuleBindingRequest) =>
        api.patch<BonusRuleResult>(`${BASE}/${id}/binding`, body).then((r) => r.data),

    changePeriod: (id: number, body: ChangeBonusRulePeriodRequest) =>
        api.patch<BonusRuleResult>(`${BASE}/${id}/period`, body).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
