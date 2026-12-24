import { useId } from 'react';

// Ô nhập kèm nhãn và lỗi. Dùng as="select" hoặc as="textarea" khi cần.
export default function Field({ label, error, hint, as: Control = 'input', ...props }) {
  const id = useId();
  const note = error || hint;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Control
        id={id}
        className="control"
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        {...props}
      />
      {note && <p id={`${id}-note`} className={error ? 'field-error' : 'field-hint'}>{note}</p>}
    </div>
  );
}
