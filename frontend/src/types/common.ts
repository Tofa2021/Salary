export interface PageResult<T> {
    items: T[];
    totalElements: number;
    totalPages: number;
    number: number;
    size: number;
    first: boolean;
    last: boolean;
    empty: boolean;
    numberOfElements: number;
}

export interface SpringPage<T> {
    content: T[];
    totalElements: number;
    totalPages: number;
    number: number;
    size: number;
    first: boolean;
    last: boolean;
    empty: boolean;
    numberOfElements: number;
}

export type Role = 'ADMIN' | 'ACCOUNTANT' | 'HR' | 'ANALYST' | 'VIEWER' | 'TIMEKEEPER';

export interface PageQuery {
    page?: number;
    size?: number;
}

export enum RateType {
    HOURLY = 'HOURLY',
    DAILY = 'DAILY',
    MONTHLY = 'MONTHLY',
    PIECEWORK = 'PIECEWORK',
    COMMISSION = 'COMMISSION',
}

export enum Base {
    GROSS = 'GROSS',
    GROSS_MINUS_TAX = 'GROSS_MINUS_TAX',
    NET = 'NET',
}

export enum ContractType {
    INDEFINITE = 'INDEFINITE',
    FIXED_TERM = 'FIXED_TERM',
    CONTRACT = 'CONTRACT',
}

export const CONTRACT_TYPE_LABELS: Record<ContractType, string> = {
    [ContractType.INDEFINITE]: 'Бессрочный',
    [ContractType.FIXED_TERM]: 'Срочный',
    [ContractType.CONTRACT]: 'Договор подряда',
};
