import { ReactNode, useId } from 'react';
import styles from './FormField.module.css';

export interface FormFieldProps {
    label?: ReactNode;
    hint?: ReactNode;
    error?: ReactNode;
    required?: boolean;
    htmlFor?: string;
    children: (props: {
        id: string;
        'aria-describedby'?: string;
        'aria-invalid'?: boolean;
    }) => ReactNode;
}

export function FormField({ label, hint, error, required, htmlFor, children }: FormFieldProps) {
    const autoId = useId();
    const id = htmlFor ?? autoId;
    const hintId = hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

    return (
        <div className={styles.field}>
            {label && (
                <label htmlFor={id} className={styles.label}>
                    {label}
                    {required && (
                        <span className={styles.required} aria-hidden="true">
                            *
                        </span>
                    )}
                </label>
            )}
            {children({
                id,
                'aria-describedby': describedBy,
                'aria-invalid': Boolean(error) || undefined,
            })}
            {hint && !error && (
                <span id={hintId} className={styles.hint}>
                    {hint}
                </span>
            )}
            {error && (
                <span id={errorId} className={styles.error} role="alert">
                    {error}
                </span>
            )}
        </div>
    );
}
