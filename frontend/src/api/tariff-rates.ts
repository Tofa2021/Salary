import api from './client';
import { PageQuery, PageResult, RateType } from '../types/common';
import { DateRange } from '../types/date-range';

export interface TariffRateResult {
    id: number;
    positionId: number;
    amount: number;
    currency: string;
    type: RateType;
    validPeriod: DateRange;
}

export interface CreateTariffRateCommand {
    positionId: number;
    amount: number;
    currency: string;
    type: RateType;
    validPeriod: DateRange;
}

export interface UpdateTariffRateAmountCommand {
    amount: number;
    currency: string;
}

export interface UpdateTariffRatePeriodCommand {
    validPeriod: DateRange;
}

const BASE = '/tariff-rates';

export const tariffRatesApi = {
    create: (body: CreateTariffRateCommand) =>
        api.post<TariffRateResult>(BASE, body).then((r) => r.data),

    get: (id: number) => api.get<TariffRateResult>(`${BASE}/${id}`).then((r) => r.data),

    listByPosition: (positionId: number, params?: PageQuery) =>
        api
            .get<PageResult<TariffRateResult>>(BASE, { params: { positionId, ...params } })
            .then((r) => r.data),

    getActual: (positionId: number, date: string) =>
        api
            .get<TariffRateResult>(`${BASE}/actual`, { params: { positionId, date } })
            .then((r) => r.data),

    changeAmount: (id: number, body: UpdateTariffRateAmountCommand) =>
        api.patch<TariffRateResult>(`${BASE}/${id}/amount`, body).then((r) => r.data),

    changePeriod: (id: number, body: UpdateTariffRatePeriodCommand) =>
        api.patch<TariffRateResult>(`${BASE}/${id}/period`, body).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
