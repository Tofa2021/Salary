import { FormEvent, useState } from 'react';
import { Button, FormField, Input, Modal, Select } from '../../components/ui';
import { TimeSheetEntryCommand, TimeSheetEntryType } from '../../api/timesheets';
import styles from './TimesheetsPage.module.css';

interface TimesheetEntryModalProps {
    open: boolean;
    loading: boolean;
    onClose: () => void;
    onConfirm: (data: TimeSheetEntryCommand) => void;
}

const ENTRY_TYPE_LABELS: Record<TimeSheetEntryType, string> = {
    REGULAR: 'Работа',
    VACATION: 'Отпуск',
    SICK: 'Больничный',
};

export function TimesheetEntryModal({
    open,
    loading,
    onClose,
    onConfirm,
}: TimesheetEntryModalProps) {
    const today = new Date().toISOString().slice(0, 10);
    const [date, setDate] = useState(today);
    const [hours, setHours] = useState('8');
    const [type, setType] = useState<TimeSheetEntryType>('REGULAR');
    const [errors, setErrors] = useState<Record<string, string>>({});

    function validate(): boolean {
        const next: Record<string, string> = {};
        if (!date) next.date = 'Укажите дату';
        const h = Number(hours);
        if (Number.isNaN(h) || h <= 0 || h > 24) {
            next.hours = 'Часы должны быть от 0 до 24';
        }
        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;
        onConfirm({ date, hours: Number(hours), type });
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
                    <FormField label="Часы" required error={errors.hours}>
                        {(p) => (
                            <Input
                                {...p}
                                type="number"
                                step="0.5"
                                min="0"
                                max="24"
                                value={hours}
                                onChange={(e) => setHours(e.target.value)}
                                invalid={Boolean(errors.hours)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                    <FormField label="Тип" required>
                        {(p) => (
                            <Select
                                {...p}
                                value={type}
                                onChange={(e) => setType(e.target.value as TimeSheetEntryType)}
                                disabled={loading}
                            >
                                {(Object.keys(ENTRY_TYPE_LABELS) as TimeSheetEntryType[]).map(
                                    (t) => (
                                        <option key={t} value={t}>
                                            {ENTRY_TYPE_LABELS[t]}
                                        </option>
                                    )
                                )}
                            </Select>
                        )}
                    </FormField>
                </div>
            </form>
        </Modal>
    );
}
