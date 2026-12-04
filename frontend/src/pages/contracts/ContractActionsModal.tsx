import { FormEvent, useState } from 'react';
import { Button, FormField, Input, Modal } from '../../components/ui';
import { EmploymentContractResult } from '../../api/contracts';
import styles from './ContractsPage.module.css';

export type ContractActionType = 'extend' | 'terminate' | 'transfer';

interface ContractActionsModalProps {
    open: boolean;
    contract: EmploymentContractResult | null;
    action: ContractActionType | null;
    loading: boolean;
    onClose: () => void;
    onConfirm: (date: string) => void;
}

export function ContractActionsModal({
    open,
    contract,
    action,
    loading,
    onClose,
    onConfirm,
}: ContractActionsModalProps) {
    const today = new Date().toISOString().slice(0, 10);
    const [date, setDate] = useState(
        action === 'extend' && contract?.endDate ? contract.endDate : today
    );

    if (!contract || !action) return null;

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!date) return;
        onConfirm(date);
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="sm"
            title={action === 'extend' ? 'Продление договора' : 'Расторжение договора'}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        type="submit"
                        form="contract-action-form"
                        variant={action === 'terminate' ? 'danger' : 'primary'}
                        loading={loading}
                        disabled={loading}
                    >
                        Подтвердить
                    </Button>
                </>
            }
        >
            <form id="contract-action-form" onSubmit={handleSubmit} className={styles.formBody}>
                <p>
                    Договор: <strong className="mono">{contract.contractNumber}</strong>
                </p>

                <FormField
                    label={
                        action === 'extend'
                            ? 'Новая дата окончания договора'
                            : 'Дата досрочного расторжения'
                    }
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
            </form>
        </Modal>
    );
}
