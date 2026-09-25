'use client';

import { useActionState, useTransition } from 'react';
import { useToast } from './toast';
import { SubmitButton } from './submit-button';

interface FormAction<T = unknown> {
  (prev: T, data: FormData): Promise<T>;
}

interface UseFormActionOptions<T> {
  action: FormAction<T>;
  initialState: T;
  onSuccess?: (result: T) => void;
  onError?: (result: T) => void;
  successMessage?: string;
}

export function useFormAction<T extends { success?: boolean; message?: string }>({
  action,
  initialState,
  onSuccess,
  onError,
  successMessage,
}: UseFormActionOptions<T>) {
  const { addToast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [state, formAction, pending] = useActionState(action, initialState);

  const execute = (data: FormData) => {
    startTransition(() => {
      formAction(data);
    });
  };

  // Check if the action completed (not pending and has a result)
  if (!isPending && state && typeof state === 'object' && 'success' in state) {
    if (state.success) {
      addToast('success', successMessage || state.message || 'Operación completada');
      onSuccess?.(state);
    } else if (state.message) {
      addToast('error', state.message);
      onError?.(state);
    }
  }

  return {
    state,
    execute,
    isPending: isPending || pending,
    reset: () => formAction(initialState as any),
  };
}

export function ActionForm<T extends { success?: boolean; message?: string }>({
  action,
  initialState,
  children,
  onSuccess,
  onError,
  successMessage,
  className,
}: UseFormActionOptions<T> & {
  children: (props: { execute: (data: FormData) => void; isPending: boolean; state: T }) => React.ReactNode;
  className?: string;
}) {
  const { state, execute, isPending, reset } = useFormAction({
    action,
    initialState,
    onSuccess,
    onError,
    successMessage,
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    execute(formData);
  };

  return (
    <form onSubmit={handleSubmit} className={className}>
      {children({ execute, isPending, state })}
    </form>
  );
}