import { FormEvent, useState } from 'react';
import { Button, FormField, Input, Modal } from '../../components/ui';
import styles from './DepartmentsPage.module.css';
import { CreateDepartmentCommand, DepartmentResult } from '../../api/departments';

interface DepartmentFormModalProps {
    open: boolean;
    department?: DepartmentResult | null;
    allDepartments: DepartmentResult[];
    loading: boolean;
    onClose: () => void;
    onSubmit: (data: CreateDepartmentCommand) => void;
}

export function DepartmentFormModal({
    open,
    department,
    allDepartments,
    loading,
    onClose,
    onSubmit,
}: DepartmentFormModalProps) {
    const isEdit = Boolean(department);

    const [name, setName] = useState(department?.name ?? '');
    const [code, setCode] = useState(department?.code ?? '');
    const [parentId, setParentId] = useState(
        department?.parentId ? String(department.parentId) : ''
    );
    const [errors, setErrors] = useState<Record<string, string>>({});

    // Исключаем само подразделение из списка родителей при редактировании
    const availableParents = allDepartments.filter((d) => d.id !== department?.id);

    function validate(): boolean {
        const next: Record<string, string> = {};
        if (!name.trim()) next.name = 'Введите название подразделения';
        if (!code.trim()) next.code = 'Введите код подразделения';
        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;

        onSubmit({
            name: name.trim(),
            code: code.trim(),
            parentId: parentId ? Number(parentId) : null,
        });
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="sm"
            title={isEdit ? 'Редактирование подразделения' : 'Новое подразделение'}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        type="submit"
                        form="department-form"
                        loading={loading}
                        disabled={loading}
                    >
                        {isEdit ? 'Сохранить' : 'Создать'}
                    </Button>
                </>
            }
        >
            <form
                id="department-form"
                onSubmit={handleSubmit}
                className={styles.formBody}
                noValidate
            >
                <FormField label="Код подразделения" required error={errors.code}>
                    {(p) => (
                        <Input
                            {...p}
                            placeholder="Например: IT-01"
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                            invalid={Boolean(errors.code)}
                            disabled={loading}
                        />
                    )}
                </FormField>

                <FormField label="Наименование" required error={errors.name}>
                    {(p) => (
                        <Input
                            {...p}
                            placeholder="Отдел разработки"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            invalid={Boolean(errors.name)}
                            disabled={loading}
                        />
                    )}
                </FormField>

                <FormField label="Вышестоящее подразделение">
                    {(p) => (
                        <select
                            {...p}
                            className={styles.select}
                            value={parentId}
                            onChange={(e) => setParentId(e.target.value)}
                            disabled={loading}
                        >
                            <option value="">— Нет (корневое подразделение) —</option>
                            {availableParents.map((dept) => (
                                <option key={dept.id} value={dept.id}>
                                    {dept.code} — {dept.name}
                                </option>
                            ))}
                        </select>
                    )}
                </FormField>
            </form>
        </Modal>
    );
}
