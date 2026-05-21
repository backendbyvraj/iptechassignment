import React from "react";
import { twMerge } from "tailwind-merge";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, id, ...props }, ref) => {
    const inputId = id || props.name || label?.toLowerCase().replace(/\s/g, "-");

    return (
      <div className="space-y-1.5">
        {label && inputId && (
          <label htmlFor={inputId} className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={twMerge(
            "block w-full rounded-xl border border-slate-800/80 bg-slate-950/60 px-4 py-3 text-white placeholder-slate-500 shadow-inner transition-all duration-200 focus:bg-slate-900/90 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none sm:text-sm",
            error && "border-red-500/60 bg-red-950/15 focus:border-red-500 focus:ring-red-500/10 text-red-200 placeholder-red-700/50",
            className
          )}
          {...props}
        />
        {error && (
          <p className="mt-1 text-xs font-medium text-red-500 flex items-center gap-1 animate-fadeIn">
            <span className="text-sm">⚠️</span> {error}
          </p>
        )}
      </div>
    );
  }
);

export default Input;
