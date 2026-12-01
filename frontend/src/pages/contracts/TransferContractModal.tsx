import { FormEvent, useState } from 'react';
import { EmploymentContractResult } from '../../api/contracts';
import { DepartmentResult } from '../../api/departments';
import { PositionResult } from '../../api/positions';
import { Button, FormField, Modal, Select } from '../../components/ui';

interface TransferContractModalProps {
    open: boolean;
    contract: EmploymentContractResult | null;
    departments: DepartmentResult[];
    positions: PositionResult[];
    loading: boolean;
    onClose: () => void;
    onConfirm: (data: { newDepartmentId: number; newPositionId: number }) => void;
}

export function TransferContractModal({
    contract,
    departments,
    positions,
    loading,
    onClose,
    onConfirm,
    open,
}: TransferContractModalProps) {
    const [departmentId, setDepartmentId] = useState<number | null>(contract?.departmentId ?? null);
    const [positionId, setPositionId] = useState<number | null>(contract?.positionId ?? null);

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (departmentId == null || positionId == null) return;
        onConfirm({ newDepartmentId: departmentId, newPositionId: positionId });
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="sm"
            title={'Перевод сотрудника'}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        type="submit"
                        form="contract-action-form"
                        variant={'primary'}
                        loading={loading}
                        disabled={loading}
                        onClick={handleSubmit}
                    >
                        Подтвердить
                    </Button>
                </>
            }
        >
            <FormField label="Подразделение" required>
                {(p) => (
                    <Select
                        {...p}
                        value={departmentId ?? ''}
                        onChange={(e) =>
                            setDepartmentId(e.target.value ? Number(e.target.value) : null)
                        }
                        disabled={loading}
                    >
                        <option value="">Выберите подразделение...</option>
                        {departments.map((dept) => (
                            <option key={dept.id} value={dept.id}>
                                {dept.code} — {dept.name}
                            </option>
                        ))}
                    </Select>
                )}
            </FormField>

            <FormField label="Должность" required>
                {(p) => (
                    <Select
                        {...p}
                        value={positionId ?? ''}
                        onChange={(e) =>
                            setPositionId(e.target.value ? Number(e.target.value) : null)
                        }
                        disabled={loading}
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
        </Modal>
    );
}
