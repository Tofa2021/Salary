import { FormEvent, useState } from 'react';
import { Button, FormField, Input, Modal, Select } from '../../components/ui';
import { SurchargeHoursMap, TimeSheetEntryCommand, TimeSheetEntryType } from '../../api/timesheets';
import { ABSENCE_TYPES, ENTRY_TYPE_OPTIONS } from './TimesheetEntryTypes';
import styles from './TimesheetsPage.module.css';

interface TimesheetEntryModalProps {
    open: boolean;
    loading: boolean;
    onClose: () => void;
    onConfirm: (data: TimeSheetEntryCommand) => void;
}

export function TimesheetEntryModal({
    open,
    loading,
    onClose,
    onConfirm,
}: TimesheetEntryModalProps) {
    const today = new Date().toISOString().slice(0, 10);
    const [date, setDate] = useState(today);
    const [type, setType] = useState<TimeSheetEntryType>('WORK');
    const [totalWorkedHours, setTotalWorkedHours] = useState('8');
    const [overtimeHours, setOvertimeHours] = useState('0');
    const [nightHours, setNightHours] = useState('0');
    const [holidayHours, setHolidayHours] = useState('0');
    const [errors, setErrors] = useState<Record<string, string>>({});

    const isAbsence = ABSENCE_TYPES.has(type);

    const toHours = (raw: string): number => {
        const value = Number(raw || '0');
        return Number.isFinite(value) ? value : 0;
    };
    const surchargeTotal = toHours(overtimeHours) + toHours(nightHours) + toHours(holidayHours);
    const formatHours = (value: number): string =>
        Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, '');

    function validate(): boolean {
        const next: Record<string, string> = {};
        if (!date) next.date = 'Укажите дату';

        if (!isAbsence) {
            const total = Number(totalWorkedHours);
            const overtime = Number(overtimeHours || '0');
            const night = Number(nightHours || '0');
            const holiday = Number(holidayHours || '0');

            if (Number.isNaN(total) || total <= 0 || total > 24) {
                next.totalWorkedHours = 'Отработанные часы должны быть больше 0 и не более 24';
            }
            if (Number.isNaN(overtime) || overtime < 0 || overtime > total) {
                next.overtimeHours = 'Сверхурочные должны быть от 0 до общих отработанных часов';
            }
            if (Number.isNaN(night) || night < 0 || night > total) {
                next.nightHours = 'Ночные часы должны быть от 0 до общих отработанных часов';
            }
            if (Number.isNaN(holiday) || holiday < 0 || holiday > total) {
                next.holidayHours = 'Праздничные часы должны быть от 0 до общих отработанных часов';
            }
        }

        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;

        if (isAbsence) {
            onConfirm({
                date,
                type,
                totalWorkedHours: 0,
                surchargeHours: {},
            });
            return;
        }

        const surchargeHours: SurchargeHoursMap = {};
        const overtime = Number(overtimeHours || '0');
        const night = Number(nightHours || '0');
        const holiday = Number(holidayHours || '0');

        if (overtime > 0) surchargeHours.OVERTIME = overtime;
        if (night > 0) surchargeHours.NIGHT = night;
        if (holiday > 0) surchargeHours.HOLIDAY = holiday;

        onConfirm({
            date,
            type,
            totalWorkedHours: Number(totalWorkedHours),
            surchargeHours,
        });
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="sm"
            title="Добавить запись"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        type="submit"
                        form="timesheet-entry-form"
                        loading={loading}
                        disabled={loading}
                    >
                        Добавить
                    </Button>
                </>
            }
        >
            <form
                id="timesheet-entry-form"
                onSubmit={handleSubmit}
                className={styles.formBody}
                noValidate
            >
                <div className={styles.formGrid}>
                    <FormField label="Дата" required error={errors.date}>
                        {(p) => (
                            <Input
                                {...p}
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                invalid={Boolean(errors.date)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField label="Тип дня" required>
                        {(p) => (
                            <Select
                                {...p}
                                value={type}
                                onChange={(e) => {
                                    const nextType = e.target.value as TimeSheetEntryType;
                                    setType(nextType);
                                    if (ABSENCE_TYPES.has(nextType)) {
                                        setTotalWorkedHours('0');
                                        setOvertimeHours('0');
                                        setNightHours('0');
                                        setHolidayHours('0');
                                    } else if (totalWorkedHours === '0') {
                                        setTotalWorkedHours('8');
                                    }
                                }}
                                options={ENTRY_TYPE_OPTIONS}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    {!isAbsence && (
                        <>
                            <FormField
                                label="Всего отработано (ч)"
                                required
                                error={errors.totalWorkedHours}
                            >
                                {(p) => (
                                    <Input
                                        {...p}
                                        type="number"
                                        step="0.5"
                                        min="0.5"
                                        max="24"
                                        value={totalWorkedHours}
                                        onChange={(e) => setTotalWorkedHours(e.target.value)}
                                        invalid={Boolean(errors.totalWorkedHours)}
                                        disabled={loading}
                                    />
                                )}
                            </FormField>

                            <FormField label="Сверхурочные (ч)" error={errors.overtimeHours}>
                                {(p) => (
                                    <Input
                                        {...p}
                                        type="number"
                                        step="0.5"
                                        min="0"
                                        max="24"
                                        value={overtimeHours}
                                        onChange={(e) => setOvertimeHours(e.target.value)}
                                        invalid={Boolean(errors.overtimeHours)}
                                        disabled={loading}
                                    />
                                )}
                            </FormField>

                            <FormField label="Ночные (ч)" error={errors.nightHours}>
                                {(p) => (
                                    <Input
                                        {...p}
                                        type="number"
                                        step="0.5"
                                        min="0"
                                        max="24"
                                        value={nightHours}
                                        onChange={(e) => setNightHours(e.target.value)}
                                        invalid={Boolean(errors.nightHours)}
                                        disabled={loading}
                                    />
                                )}
                            </FormField>

                            <FormField
                                label="Праздничные / выходные (ч)"
                                error={errors.holidayHours}
                            >
                                {(p) => (
                                    <Input
                                        {...p}
                                        type="number"
                                        step="0.5"
                                        min="0"
                                        max="24"
                                        value={holidayHours}
                                        onChange={(e) => setHolidayHours(e.target.value)}
                                        invalid={Boolean(errors.holidayHours)}
                                        disabled={loading}
                                    />
                                )}
                            </FormField>
                        </>
                    )}
                </div>
                {!isAbsence && (
                    <div className={styles.surchargeSummary}>
                        <div className={styles.surchargeSummaryRow}>
                            <span>Сумма доплат</span>
                            <strong>{formatHours(surchargeTotal)} ч</strong>
                        </div>
                    </div>
                )}
            </form>
        </Modal>
    );
}
