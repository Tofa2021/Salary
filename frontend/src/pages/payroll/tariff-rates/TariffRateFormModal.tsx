import { FormEvent, useState } from 'react';
import { Button, FormField, Input, Modal, Select } from '../../../components/ui';
import { CreateTariffRateCommand, TariffRateResult } from '../../../api/tariff-rates';
import { PositionResult } from '../../../api/positions';
import { RateType } from '../../../types/common';
import { DateRange } from '../../../types/date-range';
import styles from './TariffRatesPage.module.css';

const RATE_TYPE_LABELS: Record<RateType, string> = {
    MONTHLY: 'Месячный оклад',
    HOURLY: 'Почасовая',
    DAILY: 'Подённая',
    PIECEWORK: 'Сдельная',
    COMMISSION: 'Комиссионная',
};

interface Props {
    open: boolean;
    rate: TariffRateResult | null;
    positions: PositionResult[];
    defaultPositionId?: number | null;
    loading: boolean;
    onClose: () => void;
    onCreate: (data: CreateTariffRateCommand) => void;
    onUpdate: (id: number, data: CreateTariffRateCommand) => void;
}

export function TariffRateFormModal({
    open,
    rate,
    positions,
    defaultPositionId,
    loading,
    onClose,
    onCreate,
    onUpdate,
}: Props) {
    const isEdit = Boolean(rate);
    const [positionId, setPositionId] = useState(
        rate ? String(rate.positionId) : defaultPositionId ? String(defaultPositionId) : ''
    );
    const [amount, setAmount] = useState(rate?.amount ? String(rate.amount) : '');
    const [currency, setCurrency] = useState(rate?.currency ?? 'BYN');
    const [type, setType] = useState<RateType>(rate?.type ?? RateType.MONTHLY);
    const [validStart, setValidStart] = useState(rate?.validPeriod?.from ?? '');
    const [validEnd, setValidEnd] = useState(rate?.validPeriod?.to ?? '');
    const [errors, setErrors] = useState<Record<string, string>>({});

    function validate(): boolean {
        const next: Record<string, string> = {};
        if (!positionId) next.positionId = 'Выберите должность';
        const a = Number(amount);
        if (Number.isNaN(a) || a <= 0) next.amount = 'Сумма должна быть больше 0';
        if (!validStart) next.validStart = 'Укажите начало периода';
        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;
        const validPeriod: DateRange = { from: validStart, to: validEnd || null };
        const payload: CreateTariffRateCommand = {
            positionId: Number(positionId),
            amount: Number(amount),
            currency,
            type,
            validPeriod,
        };
        if (isEdit && rate) onUpdate(rate.id, payload);
        else onCreate(payload);
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="lg"
            title={isEdit ? 'Изменить тарифную ставку' : 'Новая тарифная ставка'}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button type="submit" form="tariff-form" loading={loading} disabled={loading}>
                        {isEdit ? 'Сохранить' : 'Создать'}
                    </Button>
                </>
            }
        >
            <form id="tariff-form" onSubmit={handleSubmit} className={styles.formBody} noValidate>
                <div className={styles.formGrid}>
                    <FormField label="Должность" required error={errors.positionId}>
                        {(p) => (
                            <Select
                                {...p}
                                value={positionId}
                                onChange={(e) => setPositionId(e.target.value)}
                                invalid={Boolean(errors.positionId)}
                                disabled={loading || isEdit}
                            >
                                <option value="">Выберите должность...</option>
                                {positions.map((pos) => (
                                    <option key={pos.id} value={pos.id}>
                                        {pos.name}
                                    </option>
                                ))}
                            </Select>
                        )}
                    </FormField>
                    <FormField label="Тип ставки" required>
                        {(p) => (
                            <Select
                                {...p}
                                value={type}
                                onChange={(e) => setType(e.target.value as RateType)}
                                disabled={loading}
                            >
                                {Object.entries(RATE_TYPE_LABELS).map(([k, v]) => (
                                    <option key={k} value={k}>
                                        {v}
                                    </option>
                                ))}
                            </Select>
                        )}
                    </FormField>
                    <FormField label="Сумма" required error={errors.amount}>
                        {(p) => (
                            <Input
                                {...p}
                                type="number"
                                step="0.01"
                                min="0"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                invalid={Boolean(errors.amount)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                    <FormField label="Валюта" required>
                        {(p) => (
                            <Select
                                {...p}
                                value={currency}
                                onChange={(e) => setCurrency(e.target.value)}
                                disabled={loading}
                            >
                                {['BYN', 'RUB', 'USD', 'EUR'].map((c) => (
                                    <option key={c} value={c}>
                                        {c}
                                    </option>
                                ))}
                            </Select>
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
                    <FormField label="Период по">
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
