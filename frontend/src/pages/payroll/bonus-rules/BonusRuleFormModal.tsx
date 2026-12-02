import { FormEvent, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, FormField, Input, Modal, Select } from '../../../components/ui';
import {
    BonusPeriodicity,
    BonusRuleResult,
    BonusType,
    CreateBonusRuleRequest,
} from '../../../api/bonus-rules';
import { DateRange } from '../../../types/date-range';
import styles from './BonusRulesPage.module.css';
import { PositionResult, positionsApi } from '../../../api/positions';
import { EmployeeResult, employeesApi } from '../../../api/employees';
import { contractsApi, EmploymentContractResult } from '../../../api/contracts';

export const BONUS_TYPE_OPTIONS: { value: BonusType; label: string }[] = [
    { value: 'PERCENT_BASE', label: 'Процент от оклада' },
    { value: 'FIXED', label: 'Фиксированная сумма' },
    { value: 'PER_UNIT', label: 'За объём выработки' },
    { value: 'PERCENT_SALES', label: 'Процент / ставка с продаж' },
];

export const BONUS_PERIODICITY_OPTIONS: { value: BonusPeriodicity; label: string }[] = [
    { value: 'MONTHLY', label: 'Ежемесячно' },
    { value: 'QUARTERLY', label: 'Ежеквартально' },
    { value: 'ANNUAL', label: 'Ежегодно' },
    { value: 'ONE_TIME', label: 'Разово' },
];

const TARGET_TYPE_OPTIONS = [
    { value: 'POSITION', label: 'По должности' },
    { value: 'CONTRACT', label: 'По трудовому договору' },
];

export interface BonusRuleFormData {
    name: string;
    type: BonusType;
    periodicity: BonusPeriodicity;
    percentage: number | null;
    fixedAmount: { amount: number; currency: string } | null;
    ratePerUnit: number | null;
    positionId: number | null;
    contractId: number | null;
    validPeriod: DateRange;
}

interface Props {
    open: boolean;
    rule: BonusRuleResult | null;
    loading: boolean;
    onClose: () => void;
    onCreate: (data: CreateBonusRuleRequest) => void;
    onUpdate: (id: number, data: BonusRuleFormData) => void;
}

export function BonusRuleFormModal({ open, rule, loading, onClose, onCreate, onUpdate }: Props) {
    const isEdit = Boolean(rule);
    const [name, setName] = useState(rule?.name ?? '');
    const [type, setType] = useState<BonusType>(rule?.type ?? 'PERCENT_BASE');
    const [periodicity, setPeriodicity] = useState<BonusPeriodicity>(
        rule?.periodicity ?? 'MONTHLY'
    );
    const [percentage, setPercentage] = useState(
        rule?.percentage != null ? String(rule.percentage) : ''
    );
    const [fixedAmount, setFixedAmount] = useState(
        rule?.fixedAmount != null ? String(rule.fixedAmount) : ''
    );
    const [currency, setCurrency] = useState(rule?.currency ?? 'BYN');
    const [ratePerUnit, setRatePerUnit] = useState(
        rule?.ratePerUnit != null ? String(rule.ratePerUnit) : ''
    );

    const [targetType, setTargetType] = useState<'POSITION' | 'CONTRACT'>(
        rule?.contractId != null ? 'CONTRACT' : 'POSITION'
    );
    const [positionId, setPositionId] = useState(
        rule?.positionId != null ? String(rule.positionId) : ''
    );
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
    const [contractId, setContractId] = useState(
        rule?.contractId != null ? String(rule.contractId) : ''
    );

    const [validStart, setValidStart] = useState(rule?.from ?? '');
    const [validEnd, setValidEnd] = useState(rule?.to ?? '');
    const [errors, setErrors] = useState<Record<string, string>>({});

    const { data: positions = [], isLoading: positionsLoading } = useQuery({
        queryKey: ['positions', 'for-bonus-rules'],
        queryFn: async () => (await positionsApi.list({ page: 0, size: 200 })).content ?? [],
        enabled: open,
    });

    const { data: employees = [], isLoading: employeesLoading } = useQuery({
        queryKey: ['employees', 'for-bonus-rules'],
        queryFn: async () => (await employeesApi.list({ page: 0, size: 200 })).items ?? [],
        enabled: open && targetType === 'CONTRACT',
    });

    const parsedEmployeeId = selectedEmployeeId ? Number(selectedEmployeeId) : null;

    const { data: contracts = [], isLoading: contractsLoading } = useQuery({
        queryKey: ['contracts', 'by-employee', parsedEmployeeId],
        queryFn: () => contractsApi.listByEmployee(parsedEmployeeId!),
        enabled:
            open && targetType === 'CONTRACT' && parsedEmployeeId != null && parsedEmployeeId > 0,
    });

    const positionOptions = useMemo(() => {
        return positions.map((pos: PositionResult) => ({
            value: String(pos.id),
            label: `${pos.name} (разряд ${pos.tariffCategory}) · #${pos.id}`,
        }));
    }, [positions]);

    const employeeOptions = useMemo(() => {
        return employees.map((emp: EmployeeResult) => ({
            value: String(emp.id),
            label: formatEmployeeOptionLabel(emp),
        }));
    }, [employees]);

    const contractOptions = useMemo(() => {
        return contracts.map((c: EmploymentContractResult) => ({
            value: String(c.id),
            label: formatContractOptionLabel(c),
        }));
    }, [contracts]);

    const isPercentage = type === 'PERCENT_BASE';
    const isFixed = type === 'FIXED';
    const isUnitBased = type === 'PER_UNIT' || type === 'PERCENT_SALES';

    function validate(): boolean {
        const next: Record<string, string> = {};
        if (!name.trim()) next.name = 'Укажите название премии';

        if (isPercentage) {
            const p = Number(percentage);
            if (!percentage.trim() || Number.isNaN(p) || p < 0 || p > 100) {
                next.percentage = 'Укажите процент от 0 до 100';
            }
        }
        if (isFixed) {
            const a = Number(fixedAmount);
            if (!fixedAmount.trim() || Number.isNaN(a) || a <= 0) {
                next.fixedAmount = 'Укажите сумму больше 0';
            }
            if (!currency.trim()) next.currency = 'Укажите валюту';
        }
        if (isUnitBased) {
            const u = Number(ratePerUnit);
            if (!ratePerUnit.trim() || Number.isNaN(u) || u <= 0) {
                next.ratePerUnit = 'Укажите расценку больше 0';
            }
        }

        if (targetType === 'POSITION') {
            const pid = Number(positionId);
            if (!positionId.trim() || Number.isNaN(pid) || pid <= 0) {
                next.positionId = 'Выберите должность';
            }
        } else {
            const cid = Number(contractId);
            if (!contractId.trim() || Number.isNaN(cid) || cid <= 0) {
                next.contractId = 'Выберите договор';
            }
        }

        if (!validStart) next.validStart = 'Укажите начало периода';
        if (validStart && validEnd && validEnd < validStart) {
            next.validEnd = 'Дата окончания не может быть раньше начала';
        }

        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function formatEmployeeFullName(
        emp: Pick<EmployeeResult, 'surname' | 'name' | 'middleName'>
    ): string {
        return [emp.surname, emp.name, emp.middleName].filter(Boolean).join(' ').trim();
    }

    function formatEmployeeOptionLabel(emp: EmployeeResult): string {
        const fullName = formatEmployeeFullName(emp) || `Сотрудник #${emp.id}`;
        const tabNumber = emp.personnelNumber ? ` · таб. № ${emp.personnelNumber}` : '';
        return `${fullName}${tabNumber} (#${emp.id})`;
    }

    function formatContractOptionLabel(contract: EmploymentContractResult): string {
        const numberPart = contract.contractNumber
            ? `Договор № ${contract.contractNumber}`
            : `Договор #${contract.id}`;
        const periodPart = contract.startDate ? ` · с ${contract.startDate}` : '';
        const statusPart = contract.active ? '' : ' · неактивен';
        return `${numberPart}${periodPart}${statusPart}`;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;

        const validPeriod: DateRange = { from: validStart, to: validEnd || null };
        const curr = currency.trim().toUpperCase() || 'BYN';

        const payload: BonusRuleFormData = {
            name: name.trim(),
            type,
            periodicity,
            percentage: isPercentage ? Number(percentage) : null,
            fixedAmount: isFixed ? { amount: Number(fixedAmount), currency: curr } : null,
            ratePerUnit: isUnitBased ? Number(ratePerUnit) : null,
            positionId: targetType === 'POSITION' ? Number(positionId) : null,
            contractId: targetType === 'CONTRACT' ? Number(contractId) : null,
            validPeriod,
        };

        if (isEdit && rule) onUpdate(rule.id, payload);
        else
            onCreate({
                name: payload.name,
                type: payload.type,
                periodicity: payload.periodicity,
                percentage: payload.percentage,
                fixedAmount: payload.fixedAmount,
                ratePerUnit: payload.ratePerUnit,
                contractId: payload.contractId,
                positionId: payload.positionId,
                validPeriodStart: payload.validPeriod.from,
                validPeriodEnd: payload.validPeriod.to,
            });
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="md"
            title={isEdit ? 'Изменить правило премии' : 'Новое правило премии'}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        type="submit"
                        form="bonus-rule-form"
                        loading={loading}
                        disabled={loading}
                    >
                        {isEdit ? 'Сохранить' : 'Создать'}
                    </Button>
                </>
            }
        >
            <form
                id="bonus-rule-form"
                onSubmit={handleSubmit}
                className={styles.formBody}
                noValidate
            >
                <div className={styles.formGrid}>
                    <FormField label="Название премии" required error={errors.name}>
                        {(p) => (
                            <Input
                                {...p}
                                placeholder="Например: Ежемесячная премия за KPI"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                invalid={Boolean(errors.name)}
                                disabled={loading || isEdit}
                            />
                        )}
                    </FormField>

                    <FormField label="Периодичность" required>
                        {(p) => (
                            <Select
                                {...p}
                                value={periodicity}
                                onChange={(e) => setPeriodicity(e.target.value as BonusPeriodicity)}
                                options={BONUS_PERIODICITY_OPTIONS}
                                disabled={loading || isEdit}
                            />
                        )}
                    </FormField>

                    <FormField label="Способ расчёта" required>
                        {(p) => (
                            <Select
                                {...p}
                                value={type}
                                onChange={(e) => setType(e.target.value as BonusType)}
                                options={BONUS_TYPE_OPTIONS}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    {isPercentage && (
                        <FormField label="Процент, %" required error={errors.percentage}>
                            {(p) => (
                                <Input
                                    {...p}
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="100"
                                    value={percentage}
                                    onChange={(e) => setPercentage(e.target.value)}
                                    invalid={Boolean(errors.percentage)}
                                    disabled={loading}
                                />
                            )}
                        </FormField>
                    )}

                    {isFixed && (
                        <>
                            <FormField label="Сумма" required error={errors.fixedAmount}>
                                {(p) => (
                                    <Input
                                        {...p}
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={fixedAmount}
                                        onChange={(e) => setFixedAmount(e.target.value)}
                                        invalid={Boolean(errors.fixedAmount)}
                                        disabled={loading}
                                    />
                                )}
                            </FormField>
                            <FormField label="Валюта" required error={errors.currency}>
                                {(p) => (
                                    <Input
                                        {...p}
                                        value={currency}
                                        onChange={(e) => setCurrency(e.target.value)}
                                        invalid={Boolean(errors.currency)}
                                        disabled={loading}
                                    />
                                )}
                            </FormField>
                        </>
                    )}

                    {isUnitBased && (
                        <FormField
                            label={
                                type === 'PER_UNIT'
                                    ? 'Расценка за единицу'
                                    : 'Коэффициент / ставка с продаж'
                            }
                            required
                            error={errors.ratePerUnit}
                        >
                            {(p) => (
                                <Input
                                    {...p}
                                    type="number"
                                    step="0.0001"
                                    min="0"
                                    value={ratePerUnit}
                                    onChange={(e) => setRatePerUnit(e.target.value)}
                                    invalid={Boolean(errors.ratePerUnit)}
                                    disabled={loading}
                                />
                            )}
                        </FormField>
                    )}

                    <FormField label="Кому назначается" required>
                        {(p) => (
                            <Select
                                {...p}
                                value={targetType}
                                onChange={(e) => {
                                    const nextType = e.target.value as 'POSITION' | 'CONTRACT';
                                    setTargetType(nextType);
                                    if (nextType === 'POSITION') {
                                        setContractId('');
                                    } else {
                                        setPositionId('');
                                    }
                                }}
                                options={TARGET_TYPE_OPTIONS}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    {targetType === 'POSITION' ? (
                        <FormField label="Должность" required error={errors.positionId}>
                            {(p) =>
                                positionOptions.length > 0 ? (
                                    <Select
                                        {...p}
                                        value={positionId}
                                        onChange={(e) => setPositionId(e.target.value)}
                                        options={[
                                            {
                                                value: '',
                                                label: positionsLoading
                                                    ? 'Загрузка должностей...'
                                                    : 'Выберите должность',
                                            },
                                            ...positionOptions,
                                        ]}
                                        invalid={Boolean(errors.positionId)}
                                        disabled={loading || positionsLoading}
                                    />
                                ) : (
                                    <Input
                                        {...p}
                                        type="number"
                                        min="1"
                                        placeholder={
                                            positionsLoading ? 'Загрузка...' : 'ID должности'
                                        }
                                        value={positionId}
                                        onChange={(e) => setPositionId(e.target.value)}
                                        invalid={Boolean(errors.positionId)}
                                        disabled={loading || positionsLoading}
                                    />
                                )
                            }
                        </FormField>
                    ) : (
                        <>
                            <FormField label="Сотрудник">
                                {(p) =>
                                    employeeOptions.length > 0 ? (
                                        <Select
                                            {...p}
                                            value={selectedEmployeeId}
                                            onChange={(e) => {
                                                setSelectedEmployeeId(e.target.value);
                                                setContractId('');
                                            }}
                                            options={[
                                                {
                                                    value: '',
                                                    label: employeesLoading
                                                        ? 'Загрузка сотрудников...'
                                                        : 'Выберите сотрудника для списка договоров',
                                                },
                                                ...employeeOptions,
                                            ]}
                                            disabled={loading || employeesLoading}
                                        />
                                    ) : (
                                        <Input
                                            {...p}
                                            type="number"
                                            min="1"
                                            placeholder="ID сотрудника"
                                            value={selectedEmployeeId}
                                            onChange={(e) => {
                                                setSelectedEmployeeId(e.target.value);
                                                setContractId('');
                                            }}
                                            disabled={loading}
                                        />
                                    )
                                }
                            </FormField>

                            <FormField label="Трудовой договор" required error={errors.contractId}>
                                {(p) =>
                                    contractOptions.length > 0 ? (
                                        <Select
                                            {...p}
                                            value={contractId}
                                            onChange={(e) => setContractId(e.target.value)}
                                            options={[
                                                {
                                                    value: '',
                                                    label: contractsLoading
                                                        ? 'Загрузка договоров...'
                                                        : 'Выберите договор',
                                                },
                                                ...contractOptions,
                                            ]}
                                            invalid={Boolean(errors.contractId)}
                                            disabled={loading || contractsLoading}
                                        />
                                    ) : (
                                        <Input
                                            {...p}
                                            type="number"
                                            min="1"
                                            placeholder={
                                                contractsLoading
                                                    ? 'Загрузка договоров...'
                                                    : parsedEmployeeId
                                                      ? 'У сотрудника нет договоров (или введите ID вручную)'
                                                      : 'Выберите сотрудника или введите ID договора'
                                            }
                                            value={contractId}
                                            onChange={(e) => setContractId(e.target.value)}
                                            invalid={Boolean(errors.contractId)}
                                            disabled={loading || contractsLoading}
                                        />
                                    )
                                }
                            </FormField>
                        </>
                    )}

                    <FormField label="Действует с" required error={errors.validStart}>
                        {(p) => (
                            <Input
                                {...p}
                                type="date"
                                value={validStart}
                                onChange={(e) => setValidStart(e.target.value)}
                                invalid={Boolean(errors.validStart)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField label="Действует по" error={errors.validEnd}>
                        {(p) => (
                            <Input
                                {...p}
                                type="date"
                                value={validEnd}
                                min={validStart || undefined}
                                onChange={(e) => setValidEnd(e.target.value)}
                                invalid={Boolean(errors.validEnd)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                </div>
            </form>
        </Modal>
    );
}
