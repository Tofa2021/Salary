import { forwardRef, InputHTMLAttributes, ReactNode, useEffect, useRef } from 'react';
import styles from './Checkbox.module.css';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
    label?: ReactNode;
    indeterminate?: boolean;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
    { label, indeterminate = false, className, ...rest },
    ref
) {
    const innerRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        if (innerRef.current) {
            innerRef.current.indeterminate = indeterminate;
        }
    }, [indeterminate]);

    function setRefs(node: HTMLInputElement | null) {
        innerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
    }

    return (
        <label
            className={[styles.wrapper, className].filter(Boolean).join(' ')}
            data-disabled={rest.disabled || undefined}
        >
            <input ref={setRefs} type="checkbox" className={styles.input} {...rest} />
            <span className={styles.box} aria-hidden="true" />
            {label && <span className={styles.label}>{label}</span>}
        </label>
    );
});
