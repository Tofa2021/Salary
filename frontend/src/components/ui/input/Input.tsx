import { forwardRef, InputHTMLAttributes, ReactNode } from 'react';
import styles from './Input.module.css';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
    invalid?: boolean;
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
    { invalid, leftIcon, rightIcon, className, ...rest },
    ref
) {
    const inputClasses = [
        styles.input,
        invalid && styles.invalid,
        leftIcon && styles.withLeft,
        rightIcon && styles.withRight,
        className,
    ]
        .filter(Boolean)
        .join(' ');

    if (!leftIcon && !rightIcon) {
        return (
            <input
                ref={ref}
                className={inputClasses}
                aria-invalid={invalid || undefined}
                {...rest}
            />
        );
    }

    return (
        <span className={styles.wrapper}>
            {leftIcon && <span className={styles.leftIcon}>{leftIcon}</span>}
            <input
                ref={ref}
                className={inputClasses}
                aria-invalid={invalid || undefined}
                {...rest}
            />
            {rightIcon && <span className={styles.rightIcon}>{rightIcon}</span>}
        </span>
    );
});
