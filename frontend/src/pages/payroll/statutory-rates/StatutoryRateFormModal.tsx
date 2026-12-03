import { FormEvent, useState } from 'react';
import { Button, FormField, Input, Modal, Select } from '../../../components/ui';
import {
    CreateStatutoryRateRequest,
    MoneyPayload,
    StatutoryRateResult,
} from '../../../api/statutory-rates';
import { DateRange } from '../../../types/date-range';
import styles from './StatutoryRatesPage.module.css';

export const STATUTORY_RATE_OPTIONS = [
    { value: 'INCOME_TAX', label: 'Подоходный налог (INCOME_TAX)' },
    { value: 'SOCIAL_EMPLOYEE', label: 'Взнос в ФСЗН с работника (SOCIAL_EMPLOYEE)' },
];

export interface StatutoryRateFormData {
    code: string;
    rate: number;
    threshold: MoneyPayload | null;
    validPeriod: DateRange;
}

interface Props {
    open: boolean;
    rateItem: StatutoryRateResult | null;
    defaultCode: string;
    loading: boolean;
    onClose: () => void;
    onCreate: (data: CreateStatutoryRateRequest) => void;
    onUpdate: (id: number, data: StatutoryRateFormData) => void;
}

export function StatutoryRateFormModal({
    open,
    rateItem,
    defaultCode,
    loading,
    onClose,
    onCreate,
    onUpdate,
}: Props) {
    const isEdit = Boolean(rateItem);
    const [code, setCode] = useState(rateItem?.code ?? defaultCode);
    const [rate, setRate] = useState(rateItem?.rate != null ? String(rateItem.rate) : '');
    const [threshold, setThreshold] = useState(
        rateItem?.threshold != null ? String(rateItem.threshold) : ''
    );
    const [currency, setCurrency] = useState(rateItem?.currency ?? 'BYN');
    const [validStart, setValidStart] = useState(rateItem?.from ?? '');
    const [validEnd, setValidEnd] = useState(rateItem?.to ?? '');
    const [errors, setErrors] = useState<Record<string, string>>({});

    function validate(): boolean {
        const next: Record<string, string> = {};
        if (!code) next.code = 'Выберите вид ставки';

        const r = Number(rate);
        if (!rate.trim() || Number.isNaN(r) || r < 0 || r > 100) {
            next.rate = 'Укажите ставку от 0 до 100%';
        }

        if (threshold.trim()) {
            const t = Number(threshold);
            if (Number.isNaN(t) || t < 0) {
                next.threshold = 'Укажите корректный порог (≥ 0)';
            }
            if (!currency.trim()) {
                next.currency = 'Укажите валюту';
            }
        }

        if (!validStart) next.validStart = 'Укажите начало периода';
        if (validStart && validEnd && validEnd < validStart) {
            next.validEnd = 'Дата окончания не может быть раньше начала';
        }

        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;

        const validPeriod: DateRange = {
            from: validStart,
            to: validEnd || null,
        };

        const thresholdMoney: MoneyPayload | null = threshold.trim()
            ? {
                  amount: Number(threshold),
                  currency: currency.trim().toUpperCase() || 'BYN',
              }
            : null;

        const payload: StatutoryRateFormData = {
            code,
            rate: Number(rate),
            threshold: thresholdMoney,
            validPeriod,
        };

        if (isEdit && rateItem) onUpdate(rateItem.id, payload);
        else onCreate(payload);
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="md"
            title={isEdit ? 'Изменить обязательную ставку' : 'Новая обязательная ставка'}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        type="submit"
                        form="statutory-rate-form"
                        loading={loading}
                        disabled={loading}
                    >
                        {isEdit ? 'Сохранить' : 'Создать'}
                    </Button>
                </>
            }
        >
            <form
                id="statutory-rate-form"
                onSubmit={handleSubmit}
                className={styles.formBody}
                noValidate
            >
                <div className={styles.formGrid}>
                    <FormField label="Вид налога / взноса" required error={errors.code}>
                        {(p) => (
                            <Select
                                {...p}
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                options={STATUTORY_RATE_OPTIONS}
                                disabled={loading || isEdit}
                            />
                        )}
                    </FormField>
                    <FormField label="Ставка, %" required error={errors.rate}>
                        {(p) => (
                            <Input
                                {...p}
                                type="number"
                                step="0.01"
                                min="0"
                                max="100"
                                value={rate}
                                onChange={(e) => setRate(e.target.value)}
                                invalid={Boolean(errors.rate)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                    <FormField label="Необлагаемый порог / вычет" error={errors.threshold}>
                        {(p) => (
                            <Input
                                {...p}
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="Нет порога"
                                value={threshold}
                                onChange={(e) => setThreshold(e.target.value)}
                                invalid={Boolean(errors.threshold)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                    <FormField label="Валюта порога" error={errors.currency}>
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
                    <FormField label="Период с" required error={errors.validStart}>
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
                    <FormField label="Период по" error={errors.validEnd}>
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
