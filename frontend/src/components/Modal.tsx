import React from "react";
import { createPortal } from "react-dom";
import { twMerge } from "tailwind-merge";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

const Modal = ({ isOpen, onClose, title, children, footer, className }: ModalProps) => {
  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm overflow-y-auto p-4 animate-fadeIn">
      <div
        className={twMerge(
          "relative bg-slate-900/95 border border-slate-800/80 backdrop-blur-2xl rounded-2xl shadow-2xl shadow-black/80 max-w-lg w-full max-h-[90vh] flex flex-col transition-all duration-300 scale-100",
          className
        )}
        onClick={(e) => e.stopPropagation()} // Prevent click from closing modal
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800/60">
          <h3 className="text-lg font-bold text-white tracking-tight">{title}</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-slate-800/50 p-1.5 rounded-lg transition-colors"
            aria-label="Close"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
                d="M6 18L18 6M6 6l12 12"
              ></path>
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-grow text-slate-200">{children}</div>

        {/* Footer */}
        {footer && <div className="flex items-center p-5 border-t border-slate-800/60 bg-slate-950/20 rounded-b-2xl">{footer}</div>}
      </div>
    </div>,
    document.body
  );
};

export default Modal;
