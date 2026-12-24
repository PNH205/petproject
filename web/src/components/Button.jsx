// variant: primary, secondary, danger. loading khóa nút để không gửi hai lần.
export default function Button({ variant = 'primary', loading = false, disabled, type = 'button', className = '', children, ...props }) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <span className="spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}
