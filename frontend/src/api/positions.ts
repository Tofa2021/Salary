import api from './client';
import { PageQuery, SpringPage } from '../types/common';

export interface PositionResult {
    id: number;
    name: string;
    tariffCategory: number;
    tariffCoefficient: number;
    qualificationRequirements: string;
}

export interface PositionCommand {
    name: string;
    tariffCategory: number;
    tariffCoefficient: number;
    qualificationRequirements: string;
}

const BASE = '/positions';

export const positionsApi = {
    create: (body: PositionCommand) => api.post<PositionResult>(BASE, body).then((r) => r.data),

    get: (id: number) => api.get<PositionResult>(`${BASE}/${id}`).then((r) => r.data),

    list: (params?: PageQuery) =>
        api.get<SpringPage<PositionResult>>(BASE, { params }).then((r) => r.data),

    update: (id: number, body: PositionCommand) =>
        api.patch<PositionResult>(`${BASE}/${id}`, body).then((r) => r.data),

    remove: (id: number) => api.delete(`${BASE}/${id}`).then(() => undefined),
};
