import { forwardRef, ReactNode, SelectHTMLAttributes } from 'react';
import styles from './Select.module.css';

export interface SelectOption {
    value: string;
    label: string;
    disabled?: boolean;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
    invalid?: boolean;
    options?: SelectOption[];
    children?: ReactNode;
    placeholder?: string;
}

function Chevron() {
    return (
        <svg
            className={styles.chevron}
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
        >
            <path d="M6 8l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
    { invalid, options, children, placeholder, className, ...rest },
    ref
) {
    const classes = [styles.select, invalid && styles.invalid, className].filter(Boolean).join(' ');

    return (
        <span className={styles.wrapper}>
            <select ref={ref} className={classes} aria-invalid={invalid || undefined} {...rest}>
                {placeholder && (
                    <option value="" disabled>
                        {placeholder}
                    </option>
                )}
                {options?.map((o) => (
                    <option key={o.value} value={o.value} disabled={o.disabled}>
                        {o.label}
                    </option>
                ))}
                {children}
            </select>
            <Chevron />
        </span>
    );
});
