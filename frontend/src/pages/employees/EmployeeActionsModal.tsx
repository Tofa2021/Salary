import { FormEvent, useState } from 'react';
import { Button, FormField, Input, Modal } from '../../components/ui';
import { EmployeeResult } from '../../api/employees';
import styles from './EmployeesPage.module.css';

export type EmployeeActionType = 'transfer' | 'dismiss' | 'rehire';

interface EmployeeActionsModalProps {
    open: boolean;
    employee: EmployeeResult | null;
    action: EmployeeActionType | null;
    loading: boolean;
    onClose: () => void;
    onConfirm: (payload: { date?: string; newDepartmentId?: number }) => void;
}

const TITLES: Record<EmployeeActionType, string> = {
    transfer: 'Кадровое перемещение (перевод)',
    dismiss: 'Увольнение сотрудника',
    rehire: 'Повторный приём сотрудника',
};

export function EmployeeActionsModal({
    open,
    employee,
    action,
    loading,
    onClose,
    onConfirm,
}: EmployeeActionsModalProps) {
    const today = new Date().toISOString().slice(0, 10);
    const [date, setDate] = useState(today);
    const [newDepartmentId, setNewDepartmentId] = useState('');

    if (!employee || !action) return null;

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (action === 'transfer') {
            if (!newDepartmentId) return;
            onConfirm({ newDepartmentId: Number(newDepartmentId) });
        } else {
            if (!date) return;
            onConfirm({ date });
        }
    }

    const fullName = `${employee.surname} ${employee.name} ${employee.middleName}`.trim();

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="sm"
            title={TITLES[action]}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        type="submit"
                        form="employee-action-form"
                        variant={action === 'dismiss' ? 'danger' : 'primary'}
                        loading={loading}
                        disabled={loading}
                    >
                        Подтвердить
                    </Button>
                </>
            }
        >
            <form id="employee-action-form" onSubmit={handleSubmit} className={styles.formBody}>
                <p>
                    Сотрудник: <strong>{fullName}</strong> (таб. №{' '}
                    <span className="mono">{employee.personnelNumber}</span>)
                </p>

                {action === 'transfer' ? (
                    <FormField label="ID нового подразделения" required>
                        {(p) => (
                            <Input
                                {...p}
                                type="number"
                                min={1}
                                required
                                value={newDepartmentId}
                                onChange={(e) => setNewDepartmentId(e.target.value)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                ) : (
                    <FormField
                        label={action === 'dismiss' ? 'Дата увольнения' : 'Новая дата приёма'}
                        required
                    >
                        {(p) => (
                            <Input
                                {...p}
                                type="date"
                                required
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                )}
            </form>
        </Modal>
    );
}
