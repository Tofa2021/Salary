import { FormEvent, useState } from 'react';
import { Button, FormField, Input, Modal, Select } from '../../components/ui';
import { CreateTimeSheetCommand } from '../../api/timesheets';
import { EmployeeResult } from '../../api/employees';
import styles from './TimesheetsPage.module.css';

interface TimeSheetFormModalProps {
    open: boolean;
    employees: EmployeeResult[];
    defaultEmployeeId?: number | null;
    loading: boolean;
    onClose: () => void;
    onCreate: (data: CreateTimeSheetCommand) => void;
}

function firstDayOfMonth(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

function lastDayOfMonth(): string {
    const d = new Date();
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(
        last.getDate()
    ).padStart(2, '0')}`;
}

export function TimeSheetFormModal({
    open,
    employees,
    defaultEmployeeId,
    loading,
    onClose,
    onCreate,
}: TimeSheetFormModalProps) {
    const [employeeId, setEmployeeId] = useState(
        defaultEmployeeId ? String(defaultEmployeeId) : ''
    );
    const [periodStart, setPeriodStart] = useState(firstDayOfMonth());
    const [periodEnd, setPeriodEnd] = useState(lastDayOfMonth());
    const [errors, setErrors] = useState<Record<string, string>>({});

    function validate(): boolean {
        const next: Record<string, string> = {};
        if (!employeeId) next.employeeId = 'Выберите сотрудника';
        if (!periodStart) next.periodStart = 'Укажите начало периода';
        if (!periodEnd) next.periodEnd = 'Укажите конец периода';
        if (periodStart && periodEnd && periodEnd < periodStart) {
            next.periodEnd = 'Конец периода должен быть позже начала';
        }
        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;
        onCreate({
            employeeId: Number(employeeId),
            periodStart,
            periodEnd,
        });
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="md"
            title="Новый табель учёта рабочего времени"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        type="submit"
                        form="timesheet-form"
                        loading={loading}
                        disabled={loading}
                    >
                        Создать
                    </Button>
                </>
            }
        >
            <form
                id="timesheet-form"
                onSubmit={handleSubmit}
                className={styles.formBody}
                noValidate
            >
                <div className={styles.formGrid}>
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

                    <FormField label="Начало периода" required error={errors.periodStart}>
                        {(p) => (
                            <Input
                                {...p}
                                type="date"
                                value={periodStart}
                                onChange={(e) => setPeriodStart(e.target.value)}
                                invalid={Boolean(errors.periodStart)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField label="Конец периода" required error={errors.periodEnd}>
                        {(p) => (
                            <Input
                                {...p}
                                type="date"
                                value={periodEnd}
                                min={periodStart || undefined}
                                onChange={(e) => setPeriodEnd(e.target.value)}
                                invalid={Boolean(errors.periodEnd)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                </div>
            </form>
        </Modal>
    );
}
