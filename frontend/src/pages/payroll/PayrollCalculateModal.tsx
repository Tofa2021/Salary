import { useState } from 'react';
import { Button, Input, Modal, Select } from '../../components/ui';
import { CalculatePayrollCommand } from '../../api/payrolls';
import { EmployeeResult } from '../../api/employees';
import styles from './PayrollPage.module.css';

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

interface Props {
    open: boolean;
    employees: EmployeeResult[];
    defaultYear?: number;
    defaultMonth?: number;
    loading: boolean;
    onClose: () => void;
    onConfirm: (payload: CalculatePayrollCommand) => void;
}

export function PayrollCalculateModal({
    open,
    employees,
    defaultYear,
    defaultMonth,
    loading,
    onClose,
    onConfirm,
}: Props) {
    const now = new Date();
    const [employeeId, setEmployeeId] = useState(employees[0]?.id ? String(employees[0].id) : '');
    const [year, setYear] = useState(defaultYear ?? now.getFullYear());
    const [month, setMonth] = useState(defaultMonth ?? now.getMonth() + 1);

    const employeeOptions = employees.map((emp) => ({
        value: String(emp.id),
        label: `${emp.surname} ${emp.name} ${emp.middleName}`.trim() + ` (${emp.personnelNumber})`,
    }));

    const monthOptions = MONTHS.map((label, idx) => ({
        value: String(idx + 1),
        label,
    }));

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!employeeId) return;
        onConfirm({
            employeeId: Number(employeeId),
            year,
            month,
        });
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Рассчитать заработную плату"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSubmit}
                        loading={loading}
                        disabled={!employeeId}
                    >
                        Рассчитать
                    </Button>
                </>
            }
        >
            <form onSubmit={handleSubmit} className={styles.modalForm}>
                <label className={styles.modalForm}>
                    <span className={styles.subText}>Сотрудник</span>
                    <Select
                        value={employeeId}
                        options={employeeOptions}
                        onChange={(e) => setEmployeeId(e.target.value)}
                        required
                    />
                </label>
                <div className={styles.row2}>
                    <label className={styles.modalForm}>
                        <span className={styles.subText}>Год</span>
                        <Input
                            type="number"
                            value={String(year)}
                            onChange={(e) => setYear(Number(e.target.value))}
                            required
                        />
                    </label>
                    <label className={styles.modalForm}>
                        <span className={styles.subText}>Месяц</span>
                        <Select
                            value={String(month)}
                            options={monthOptions}
                            onChange={(e) => setMonth(Number(e.target.value))}
                            required
                        />
                    </label>
                </div>
            </form>
        </Modal>
    );
}
