'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

export function Drawer({
  open,
  onClose,
  title,
  children,
  className = '',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(open);

  useEffect(() => {
    setIsOpen(open);
  }, [open]);

  useEffect(() => {
    if (!dialogRef.current) return;
    if (isOpen) {
      dialogRef.current.showModal();
    } else {
      dialogRef.current.close();
    }
    return () => dialogRef.current?.close();
  }, [isOpen]);

  const handleClose = () => {
    setIsOpen(false);
    onClose();
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      handleClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={handleClose}
      onClick={handleBackdropClick}
      className={`fixed inset-y-0 right-0 m-0 h-full w-full max-w-lg border-l border-slate-200 bg-white flex flex-col ${className}`}
    >
      <div className="flex items-center justify-between border-b px-6 py-4 shrink-0">
        <h2 className="font-display text-lg font-semibold text-slate-950">{title}</h2>
        <button
          type="button"
          onClick={handleClose}
          className="rounded-md p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          aria-label="Cerrar formulario"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-6">{children}</div>
      <style jsx>{`
        dialog::backdrop {
          background: rgba(15, 23, 42, 0.5);
          backdrop-filter: blur(2px);
        }
      `}</style>
    </dialog>
  );
}