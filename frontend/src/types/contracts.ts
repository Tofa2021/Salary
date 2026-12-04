export enum ContractType {
    INDEFINITE = 'INDEFINITE',
    FIXED_TERM = 'FIXED_TERM',
    CONTRACT = 'CONTRACT',
}
export const ContractTypeLabels: Record<ContractType, string> = {
    [ContractType.INDEFINITE]: 'Бессрочный',
    [ContractType.FIXED_TERM]: 'Срочный',
    [ContractType.CONTRACT]: 'Контракт',
};

export enum EmploymentType {
    FULL_TIME = 'FULL_TIME',
    PART_TIME = 'PART_TIME',
}
export const EmploymentTypeLabels: Record<EmploymentType, string> = {
    [EmploymentType.FULL_TIME]: 'Полная занятость',
    [EmploymentType.PART_TIME]: 'Частичная занятость',
};

export enum PaymentSystem {
    MONTHLY_SALARY = 'MONTHLY_SALARY',
    HOURLY_RATE = 'HOURLY_RATE',
    TARIFF = 'TARIFF',
    PIECEWORK = 'PIECEWORK',
    COMMISSION = 'COMMISSION',
}
export const PaymentSystemLabels: Record<PaymentSystem, string> = {
    [PaymentSystem.MONTHLY_SALARY]: 'Месячный оклад',
    [PaymentSystem.HOURLY_RATE]: 'Почасовая ставка',
    [PaymentSystem.TARIFF]: 'Тариф',
    [PaymentSystem.PIECEWORK]: 'Сдельная',
    [PaymentSystem.COMMISSION]: 'Комиссия',
};
