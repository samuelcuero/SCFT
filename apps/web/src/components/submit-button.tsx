'use client';

import { useFormStatus } from 'react-dom';

interface SubmitButtonProps {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
  disabled?: boolean;
}

export function SubmitButton({ children, pendingText = 'Guardando…', className, disabled = false }: SubmitButtonProps) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={disabled || pending} aria-disabled={disabled || pending} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}
