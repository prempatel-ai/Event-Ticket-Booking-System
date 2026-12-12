import { createContext, useContext, useId } from 'react';
import { cx, layoutClass } from '../lib/cx.js';

export const CONTROL_CLASS =
  'block w-full box-border min-h-control px-3.5 border border-solid border-field rounded-10 bg-surface font-sans font-medium text-15 text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2';

const FieldContext = createContext(null);

export const useFieldProps = () => useContext(FieldContext);

/**
 * Form field wrapper binding a label, optional hint, and error message via aria attributes.
 * @param {{ label: string, htmlFor?: string, hint?: string, error?: string, className?: string, children: React.ReactNode }} props
 */
export function Field({ label, htmlFor, hint, error, className, children }) {
  const autoId = useId();
  const id = htmlFor ?? autoId;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = cx(hintId, errorId) || undefined;
  return (
    <div className={layoutClass(className)}>
      <label htmlFor={id} className="block text-13 font-bold mt-4 mb-1.5 text-ink">
        {label}
      </label>
      <FieldContext.Provider value={{ id, describedBy, hasError: Boolean(error) }}>
        {children}
      </FieldContext.Provider>
      {hint && (
        <div id={hintId} className="text-13 text-muted mt-1.5">
          {hint}
        </div>
      )}
      {error && (
        <div id={errorId} className="text-13 font-semibold text-danger-deep mt-1.5">
          {error}
        </div>
      )}
    </div>
  );
}
