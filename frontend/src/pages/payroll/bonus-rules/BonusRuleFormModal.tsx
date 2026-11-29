import { FormEvent, useState } from 'react';
import { Button, FormField, Input, Modal, Select } from '../../../components/ui';
import {
    BonusPeriodicity,
    BonusRuleResult,
    BonusType,
    CreateBonusRuleRequest,
} from '../../../api/bonus-rules';
import { DateRange } from '../../../types/date-range';
import styles from './BonusRulesPage.module.css';

export const BONUS_TYPE_OPTIONS: { value: BonusType; label: string }[] = [
    { value: 'PERCENT_SALARY', label: 'Процент от оклада' },
    { value: 'PERCENT_GROSS', label: 'Процент от начислений (Gross)' },
    { value: 'FIXED', label: 'Фиксированная сумма' },
    { value: 'VOLUME', label: 'За объём выработки' },
    { value: 'SALES', label: 'Процент / ставка с продаж' },
];

export const BONUS_PERIODICITY_OPTIONS: { value: BonusPeriodicity; label: string }[] = [
    { value: 'MONTHLY', label: 'Ежемесячно' },
    { value: 'QUARTERLY', label: 'Ежеквартально' },
    { value: 'ANNUAL', label: 'Ежегодно' },
    { value: 'ONE_TIME', label: 'Разово' },
];

const TARGET_TYPE_OPTIONS = [
    { value: 'POSITION', label: 'По должности' },
    { value: 'EMPLOYEE', label: 'Конкретному сотруднику' },
];

export interface BonusRuleFormData {
    name: string;
    type: BonusType;
    periodicity: BonusPeriodicity;
    percentage: number | null;
    fixedAmount: number | null;
    currency: string;
    ratePerUnit: number | null;
    positionId: number | null;
    employeeId: number | null;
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
    const [type, setType] = useState<BonusType>(rule?.type ?? 'PERCENT_SALARY');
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

    const [targetType, setTargetType] = useState<'POSITION' | 'EMPLOYEE'>(
        rule?.employeeId != null ? 'EMPLOYEE' : 'POSITION'
    );
    const [targetId, setTargetId] = useState(
        rule?.employeeId != null
            ? String(rule.employeeId)
            : rule?.positionId != null
              ? String(rule.positionId)
              : ''
    );

    const [validStart, setValidStart] = useState(rule?.validPeriod?.from ?? '');
    const [validEnd, setValidEnd] = useState(rule?.validPeriod?.to ?? '');
    const [errors, setErrors] = useState<Record<string, string>>({});

    const isPercentage = type === 'PERCENT_SALARY' || type === 'PERCENT_GROSS';
    const isFixed = type === 'FIXED';
    const isUnitBased = type === 'VOLUME' || type === 'SALES';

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

        const tid = Number(targetId);
        if (!targetId.trim() || Number.isNaN(tid) || tid <= 0) {
            next.targetId =
                targetType === 'POSITION' ? 'Укажите ID должности' : 'Укажите ID сотрудника';
        }

        if (!validStart) next.validStart = 'Укажите начало периода';

        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;

        const tid = Number(targetId);
        const validPeriod: DateRange = { from: validStart, to: validEnd || null };
        const curr = currency.trim().toUpperCase() || 'BYN';

        const payload: BonusRuleFormData = {
            name: name.trim(),
            type,
            periodicity,
            percentage: isPercentage ? Number(percentage) : null,
            fixedAmount: isFixed ? Number(fixedAmount) : null,
            currency: curr,
            ratePerUnit: isUnitBased ? Number(ratePerUnit) : null,
            positionId: targetType === 'POSITION' ? tid : null,
            employeeId: targetType === 'EMPLOYEE' ? tid : null,
            validPeriod,
        };

        if (isEdit && rule) onUpdate(rule.id, payload);
        else onCreate(payload);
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
                                type === 'VOLUME'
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
                                onChange={(e) =>
                                    setTargetType(e.target.value as 'POSITION' | 'EMPLOYEE')
                                }
                                options={TARGET_TYPE_OPTIONS}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField
                        label={targetType === 'POSITION' ? 'ID должности' : 'ID сотрудника'}
                        required
                        error={errors.targetId}
                    >
                        {(p) => (
                            <Input
                                {...p}
                                type="number"
                                min="1"
                                value={targetId}
                                onChange={(e) => setTargetId(e.target.value)}
                                invalid={Boolean(errors.targetId)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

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

                    <FormField label="Действует по">
                        {(p) => (
                            <Input
                                {...p}
                                type="date"
                                value={validEnd}
                                min={validStart || undefined}
                                onChange={(e) => setValidEnd(e.target.value)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                </div>
            </form>
        </Modal>
    );
}
