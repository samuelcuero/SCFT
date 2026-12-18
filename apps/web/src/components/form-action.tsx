'use client';

import { useActionState, useEffect, useRef, useTransition } from 'react';
import { useToast } from './toast';

export interface FormActionState {
  success: boolean;
  message: string;
}

export type FormAction<T extends FormActionState = FormActionState> = (
  prev: T,
  data: FormData,
) => Promise<T>;

interface UseFormActionOptions<T extends FormActionState> {
  action: FormAction<T>;
  initialState: T;
  onSuccess?: (result: T) => void;
  onError?: (result: T) => void;
  successMessage?: string;
}

export function useFormAction<T extends FormActionState>({
  action,
  initialState,
  onSuccess,
  onError,
  successMessage,
}: UseFormActionOptions<T>) {
  const { addToast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [state, formAction, pending] = useActionState<T, FormData>(
    action as (state: Awaited<T>, payload: FormData) => Promise<T>,
    initialState as Awaited<T>,
  );
  const lastHandledRef = useRef<T | null>(null);

  const execute = (data: FormData) => {
    startTransition(() => {
      formAction(data);
    });
  };

  useEffect(() => {
    if (pending || isPending || state === initialState || lastHandledRef.current === state) {
      return;
    }
    if (state && typeof state === 'object' && 'success' in state) {
      lastHandledRef.current = state;
      if (state.success) {
        addToast('success', successMessage || state.message || 'Operación completada');
        onSuccess?.(state);
      } else if (state.message) {
        addToast('error', state.message);
        onError?.(state);
      }
    }
  }, [state, pending, isPending, initialState, addToast, successMessage, onSuccess, onError]);

  return {
    state,
    execute,
    isPending: isPending || pending,
    reset: () => {
      lastHandledRef.current = null;
    },
  };
}

export function ActionForm<T extends FormActionState>({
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
  const { state, execute, isPending } = useFormAction({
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