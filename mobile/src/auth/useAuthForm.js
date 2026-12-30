import { useState } from 'react';

// Trạng thái chung của các biểu mẫu tài khoản: đăng nhập, đăng ký, hồ sơ, mật khẩu. submit gửi biểu mẫu, thành công thì gọi onDone.
export default function useAuthForm(initial, send, onDone) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await send(form);
      onDone();
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const fieldErrors = error?.fieldErrors ?? {};
  const hasFieldError = Object.keys(fieldErrors).some((name) => name in initial);
  return {
    submit,
    submitting,
    formError: error && !hasFieldError ? error.message : null,
    // Thuộc tính cho TextField của ô có tên name.
    field: (name) => ({
      value: form[name],
      onChangeText: (value) => setForm((current) => ({ ...current, [name]: value })),
      error: fieldErrors[name],
    }),
  };
}
