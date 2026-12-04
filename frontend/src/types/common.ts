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
