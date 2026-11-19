import api from './client';
import { PageQuery, PageResult } from '../types/common';
import { Percentage } from '../types/percentage';
import { DateRange } from '../types/date-range';
import { Money } from '../types/moneys';

export type BonusRuleType = 'PERCENTAGE' | 'FIXED';

export interface BonusRuleResult {
    id: number;
    positionId: number | null;
    employeeId: number | null;
    type: BonusRuleType;
    percentage: Percentage | null;
    fixedAmount: Money | null;
    validPeriod: DateRange;
}

export interface CreateBonusRuleCommand {
    positionId?: number | null;
    employeeId?: number | null;
    type: BonusRuleType;
    percentage?: Percentage | null;
    fixedAmount?: Money | null;
    validPeriod: DateRange;
}

export interface ChangeBonusRuleBindingCommand {
    positionId?: number | null;
    employeeId?: number | null;
}

export interface ChangeBonusRuleValueCommand {
    type: BonusRuleType;
    percentage?: Percentage | null;
    fixedAmount?: Money | null;
}

export interface ChangeBonusRulePeriodCommand {
    validPeriod: DateRange;
}

const BASE = '/bonus-rules';

export const bonusRulesApi = {
    create: (body: CreateBonusRuleCommand) =>
        api.post<BonusRuleResult>(BASE, body).then((r) => r.data),

    get: (id: number) => api.get<BonusRuleResult>(`${BASE}/${id}`).then((r) => r.data),

    list: (params?: PageQuery) =>
        api.get<PageResult<BonusRuleResult>>(BASE, { params }).then((r) => r.data),

    changeBinding: (id: number, body: ChangeBonusRuleBindingCommand) =>
        api.patch<BonusRuleResult>(`${BASE}/${id}/binding`, body).then((r) => r.data),

    changeValue: (id: number, body: ChangeBonusRuleValueCommand) =>
        api.patch<BonusRuleResult>(`${BASE}/${id}/value`, body).then((r) => r.data),

    changePeriod: (id: number, body: ChangeBonusRulePeriodCommand) =>
        api.patch<BonusRuleResult>(`${BASE}/${id}/period`, body).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
