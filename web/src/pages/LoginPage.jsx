import { useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import Button from '../components/Button';
import Field from '../components/Field';
import { landingPath } from '../routes';

export default function LoginPage() {
  const { user, endedBy, login } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={landingPath(user.role, location.state?.from)} replace />;

  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(form);
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  }

  const fieldErrors = error?.fieldErrors ?? {};
  const formError = error && !Object.keys(fieldErrors).length ? error.message : null;

  return (
    <main className="login">
      <form className="login-form" onSubmit={submit}>
        <p className="brand">Photo Studio</p>
        <h1>Đăng nhập</h1>
        {!error && endedBy === 'expired' && (
          <p className="notice" role="status">Phiên đăng nhập đã hết, vui lòng đăng nhập lại.</p>
        )}
        {formError && <p className="notice notice-error" role="alert">{formError}</p>}
        <Field label="Email" name="email" type="email" autoComplete="username" required autoFocus
          value={form.email} onChange={change} error={fieldErrors.email} />
        <Field label="Mật khẩu" name="password" type="password" autoComplete="current-password" required
          value={form.password} onChange={change} error={fieldErrors.password} />
        <Button type="submit" loading={submitting}>Đăng nhập</Button>
      </form>
    </main>
  );
}
