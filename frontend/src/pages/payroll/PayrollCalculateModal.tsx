import { FormEvent, useState } from 'react';
import { Button, FormField, Modal, Select } from '../../components/ui';
import { CalculatePayrollRequest } from '../../api/payrolls';
import { EmployeeResult } from '../../api/employees';
import styles from './PayrollPage.module.css';

interface PayrollCalculateModalProps {
    open: boolean;
    employees: EmployeeResult[];
    defaultEmployeeId?: number | null;
    loading: boolean;
    onClose: () => void;
    onConfirm: (data: CalculatePayrollRequest) => void;
}

const MONTHS = [
    'Январь',
    'Февраль',
    'Март',
    'Апрель',
    'Май',
    'Июнь',
    'Июль',
    'Август',
    'Сентябрь',
    'Октябрь',
    'Ноябрь',
    'Декабрь',
];

export function PayrollCalculateModal({
    open,
    employees,
    defaultEmployeeId,
    loading,
    onClose,
    onConfirm,
}: PayrollCalculateModalProps) {
    const now = new Date();
    const [employeeId, setEmployeeId] = useState(
        defaultEmployeeId ? String(defaultEmployeeId) : ''
    );
    const [year, setYear] = useState(now.getFullYear());
    const [month, setMonth] = useState(now.getMonth() + 1);
    const [errors, setErrors] = useState<Record<string, string>>({});

    function validate(): boolean {
        const next: Record<string, string> = {};
        if (!employeeId) next.employeeId = 'Выберите сотрудника';
        if (!year || year < 2000 || year > 2100) next.year = 'Укажите корректный год';
        if (!month || month < 1 || month > 12) next.month = 'Укажите месяц';
        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;
        onConfirm({ employeeId: Number(employeeId), year, month });
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="sm"
            title="Рассчитать зарплату"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        type="submit"
                        form="payroll-calc-form"
                        loading={loading}
                        disabled={loading}
                    >
                        Рассчитать
                    </Button>
                </>
            }
        >
            <form
                id="payroll-calc-form"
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

                    <FormField label="Месяц" required error={errors.month}>
                        {(p) => (
                            <Select
                                {...p}
                                value={String(month)}
                                onChange={(e) => setMonth(Number(e.target.value))}
                                invalid={Boolean(errors.month)}
                                disabled={loading}
                            >
                                {MONTHS.map((m, i) => (
                                    <option key={m} value={i + 1}>
                                        {m}
                                    </option>
                                ))}
                            </Select>
                        )}
                    </FormField>

                    <FormField label="Год" required error={errors.year}>
                        {(p) => (
                            <Select
                                {...p}
                                value={String(year)}
                                onChange={(e) => setYear(Number(e.target.value))}
                                invalid={Boolean(errors.year)}
                                disabled={loading}
                            >
                                {Array.from({ length: 7 }, (_, i) => now.getFullYear() - 3 + i).map(
                                    (y) => (
                                        <option key={y} value={y}>
                                            {y}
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
