import { FormEvent, useState } from 'react';
import { Button, Checkbox, FormField, Input, Modal, Select } from '../../components/ui';
import {
    CreateEmploymentContractCommand,
    EmploymentContractResult,
    UpdateEmploymentContractCommand,
} from '../../api/contracts';
import { EmployeeResult } from '../../api/employees';
import { ContractType, RateType } from '../../types/common';
import { toMoneyAmount } from '../../types/moneys';
import { percentage } from '../../types/percentage';
import styles from './ContractsPage.module.css';

interface ContractFormModalProps {
    open: boolean;
    contract?: EmploymentContractResult | null;
    employees: EmployeeResult[];
    defaultEmployeeId?: number | null;
    loading: boolean;
    onClose: () => void;
    onCreate: (data: CreateEmploymentContractCommand) => void;
    onUpdate: (id: number, data: UpdateEmploymentContractCommand) => void;
}

function detectRateType(c: EmploymentContractResult | null | undefined): RateType {
    if (!c) return RateType.MONTHLY;
    if (Number(c.baseSalary) > 0) return RateType.MONTHLY;
    if (Number(c.hourlyRate) > 0) return RateType.HOURLY;
    return RateType.MONTHLY;
}

function paymentFieldsFor(rateType: RateType) {
    switch (rateType) {
        case RateType.MONTHLY:
            return { salary: true, hourly: false, bonus: true };
        case RateType.HOURLY:
            return { salary: false, hourly: true, bonus: true };
        case RateType.DAILY:
        case RateType.PIECEWORK:
            return { salary: false, hourly: false, bonus: false };
        case RateType.COMMISSION:
            return { salary: false, hourly: false, bonus: true };
        default:
            return { salary: true, hourly: false, bonus: true };
    }
}

export function ContractFormModal({
    open,
    contract,
    employees,
    defaultEmployeeId,
    loading,
    onClose,
    onCreate,
    onUpdate,
}: ContractFormModalProps) {
    const isEdit = Boolean(contract);

    const [employeeId, setEmployeeId] = useState(
        contract ? String(contract.employeeId) : defaultEmployeeId ? String(defaultEmployeeId) : ''
    );
    const [contractNumber, setContractNumber] = useState(contract?.contractNumber ?? '');

    const [contractType, setContractType] = useState<ContractType>(
        (contract?.contractType as ContractType) ?? ContractType.FIXED_TERM
    );

    const [rateType, setRateType] = useState<RateType>(() => detectRateType(contract));

    const [startDate, setStartDate] = useState(contract?.startDate ?? '');
    const [endDate, setEndDate] = useState(contract?.endDate ?? '');
    const [mainJob, setMainJob] = useState(contract?.mainJob ?? true);

    const [baseSalary, setBaseSalary] = useState(
        contract?.baseSalary ? String(contract.baseSalary) : ''
    );
    const [hourlyRate, setHourlyRate] = useState(
        contract?.hourlyRate ? String(contract.hourlyRate) : ''
    );
    const [bonusPercent, setBonusPercent] = useState(
        contract?.bonusPercent ? String(contract.bonusPercent) : ''
    );
    const [workHoursPerWeek, setWorkHoursPerWeek] = useState(
        contract?.workHoursPerWeek ? String(contract.workHoursPerWeek) : '40'
    );

    const [errors, setErrors] = useState<Record<string, string>>({});

    const isIndefinite = contractType === ContractType.INDEFINITE;
    const payment = paymentFieldsFor(rateType);

    function validate(): boolean {
        const next: Record<string, string> = {};

        if (!isEdit) {
            if (!employeeId) next.employeeId = 'Выберите сотрудника';
            if (!contractNumber.trim()) next.contractNumber = 'Укажите номер договора';
            if (!startDate) next.startDate = 'Укажите дату начала';

            if (!isIndefinite && !endDate) {
                next.endDate = 'Укажите дату окончания';
            }
            if (!isIndefinite && endDate && startDate && endDate <= startDate) {
                next.endDate = 'Дата окончания должна быть позже даты начала';
            }
        }

        if (payment.salary) {
            const salaryNum = Number(baseSalary || 0);
            if (Number.isNaN(salaryNum) || salaryNum <= 0) {
                next.baseSalary = 'Укажите оклад больше 0';
            }
        }
        if (payment.hourly) {
            const rateNum = Number(hourlyRate || 0);
            if (Number.isNaN(rateNum) || rateNum <= 0) {
                next.hourlyRate = 'Укажите ставку больше 0';
            }
        }
        if (payment.bonus) {
            const bonusNum = Number(bonusPercent || 0);
            if (Number.isNaN(bonusNum) || bonusNum < 0 || bonusNum > 100) {
                next.bonusPercent = 'Процент премии должен быть от 0 до 100';
            }
        }

        const hoursNum = Number(workHoursPerWeek);
        if (Number.isNaN(hoursNum) || hoursNum <= 0 || hoursNum > 168) {
            next.workHoursPerWeek = 'Укажите часы в неделю (1–168)';
        }

        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;

        const salaryAmount = payment.salary ? toMoneyAmount(Number(baseSalary) || 0) : 0;
        const rateAmount = payment.hourly ? toMoneyAmount(Number(hourlyRate) || 0) : 0;
        const bonusValue = payment.bonus ? percentage(Number(bonusPercent) || 0).value : 0;
        const hours = Number(workHoursPerWeek);

        if (isEdit && contract) {
            onUpdate(contract.id, {
                baseSalary: salaryAmount,
                hourlyRate: rateAmount,
                bonusPercent: bonusValue,
                workHoursPerWeek: hours,
            });
        } else {
            onCreate({
                employeeId: Number(employeeId),
                contractNumber: contractNumber.trim(),
                startDate,
                endDate: isIndefinite ? null : endDate,
                contractType,
                baseSalary: salaryAmount,
                hourlyRate: rateAmount,
                bonusPercent: bonusValue,
                workHoursPerWeek: hours,
                mainJob,
            });
        }
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="lg"
            title={
                isEdit
                    ? `Условия оплаты по договору № ${contract?.contractNumber}`
                    : 'Новый трудовой договор'
            }
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button type="submit" form="contract-form" loading={loading} disabled={loading}>
                        {isEdit ? 'Сохранить' : 'Создать'}
                    </Button>
                </>
            }
        >
            <form id="contract-form" onSubmit={handleSubmit} className={styles.formBody} noValidate>
                <div className={styles.formGrid}>
                    {!isEdit && (
                        <>
                            <FormField label="Сотрудник" required error={errors.employeeId}>
                                {(p) => (
                                    <Select
                                        {...p}
                                        value={employeeId}
                                        onChange={(e) => setEmployeeId(e.target.value)}
                                        invalid={Boolean(errors.employeeId)}
                                        disabled={loading}
                                    >
                                        <option value="">Выберите сотрудника...</option>
                                        {employees.map((emp) => (
                                            <option key={emp.id} value={emp.id}>
                                                {emp.personnelNumber} — {emp.surname} {emp.name}{' '}
                                                {emp.middleName}
                                            </option>
                                        ))}
                                    </Select>
                                )}
                            </FormField>

                            <FormField
                                label="Номер договора"
                                required
                                error={errors.contractNumber}
                            >
                                {(p) => (
                                    <Input
                                        {...p}
                                        placeholder="ТД-2026/01"
                                        value={contractNumber}
                                        onChange={(e) => setContractNumber(e.target.value)}
                                        invalid={Boolean(errors.contractNumber)}
                                        disabled={loading}
                                    />
                                )}
                            </FormField>

                            <FormField label="Тип договора" required>
                                {(p) => (
                                    <Select
                                        {...p}
                                        value={contractType}
                                        onChange={(e) =>
                                            setContractType(e.target.value as ContractType)
                                        }
                                        disabled={loading}
                                    >
                                        <option value={ContractType.INDEFINITE}>Бессрочный</option>
                                        <option value={ContractType.FIXED_TERM}>Срочный</option>
                                        <option value={ContractType.CONTRACT}>
                                            Договор подряда
                                        </option>
                                    </Select>
                                )}
                            </FormField>

                            <FormField label="Система оплаты" required>
                                {(p) => (
                                    <Select
                                        {...p}
                                        value={rateType}
                                        onChange={(e) => setRateType(e.target.value as RateType)}
                                        disabled={loading}
                                    >
                                        <option value={RateType.MONTHLY}>Месячный оклад</option>
                                        <option value={RateType.HOURLY}>Почасовая оплата</option>
                                        <option value={RateType.DAILY}>Подённая оплата</option>
                                        <option value={RateType.PIECEWORK}>Сдельная оплата</option>
                                        <option value={RateType.COMMISSION}>Комиссионная</option>
                                    </Select>
                                )}
                            </FormField>

                            <FormField label="Дата начала" required error={errors.startDate}>
                                {(p) => (
                                    <Input
                                        {...p}
                                        type="date"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                        invalid={Boolean(errors.startDate)}
                                        disabled={loading}
                                    />
                                )}
                            </FormField>

                            {!isIndefinite && (
                                <FormField label="Дата окончания" required error={errors.endDate}>
                                    {(p) => (
                                        <Input
                                            {...p}
                                            type="date"
                                            value={endDate}
                                            min={startDate || undefined}
                                            onChange={(e) => setEndDate(e.target.value)}
                                            invalid={Boolean(errors.endDate)}
                                            disabled={loading}
                                        />
                                    )}
                                </FormField>
                            )}
                        </>
                    )}

                    {payment.salary && (
                        <FormField label="Оклад" required error={errors.baseSalary}>
                            {(p) => (
                                <Input
                                    {...p}
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    value={baseSalary}
                                    onChange={(e) => setBaseSalary(e.target.value)}
                                    invalid={Boolean(errors.baseSalary)}
                                    disabled={loading}
                                />
                            )}
                        </FormField>
                    )}

                    {payment.hourly && (
                        <FormField label="Часовая ставка" required error={errors.hourlyRate}>
                            {(p) => (
                                <Input
                                    {...p}
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    value={hourlyRate}
                                    onChange={(e) => setHourlyRate(e.target.value)}
                                    invalid={Boolean(errors.hourlyRate)}
                                    disabled={loading}
                                />
                            )}
                        </FormField>
                    )}

                    {payment.bonus && (
                        <FormField label="Процент премии (%)" error={errors.bonusPercent}>
                            {(p) => (
                                <Input
                                    {...p}
                                    type="number"
                                    step="0.1"
                                    min="0"
                                    max="100"
                                    value={bonusPercent}
                                    onChange={(e) => setBonusPercent(e.target.value)}
                                    invalid={Boolean(errors.bonusPercent)}
                                    disabled={loading}
                                />
                            )}
                        </FormField>
                    )}

                    <FormField
                        label="Норма часов в неделю"
                        required
                        error={errors.workHoursPerWeek}
                    >
                        {(p) => (
                            <Input
                                {...p}
                                type="number"
                                step="0.5"
                                min="1"
                                max="168"
                                value={workHoursPerWeek}
                                onChange={(e) => setWorkHoursPerWeek(e.target.value)}
                                invalid={Boolean(errors.workHoursPerWeek)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                </div>

                {!isEdit && (
                    <Checkbox
                        label="Основное место работы"
                        checked={mainJob}
                        onChange={(e) => setMainJob(e.target.checked)}
                        disabled={loading}
                    />
                )}
            </form>
        </Modal>
    );
}
