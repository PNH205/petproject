import { useId, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import Field from '../components/Field';
import FormDialog from '../components/FormDialog';
import { useToast } from '../components/Toast';
import { POSITION_LABEL } from '../utils/labels';

// staff là nhân viên cần sửa; bỏ trống khi tạo mới. Email và mật khẩu chỉ nhập lúc tạo.
export default function StaffFormDialog({ staff, onClose }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const positionsNoteId = useId();
  const [form, setForm] = useState({
    fullName: staff?.fullName ?? '',
    phone: staff?.phone ?? '',
    positions: staff?.positions ?? [],
    ...(!staff && { email: '', password: '' }),
  });

  const save = useMutation({
    mutationFn: () => (staff ? api.put(`/users/${staff._id}`, form) : api.post('/users', form)),
    onSuccess: ({ data }) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast(staff ? `Đã lưu tài khoản ${data.fullName}` : `Đã tạo tài khoản cho ${data.fullName}`);
      onClose();
    },
  });

  const fieldErrors = save.error?.fieldErrors ?? {};
  const field = (name) => ({
    name,
    value: form[name],
    error: fieldErrors[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
  });
  const togglePosition = (position, checked) =>
    setForm({
      ...form,
      positions: checked ? [...form.positions, position] : form.positions.filter((p) => p !== position),
    });

  return (
    <FormDialog
      title={staff ? 'Sửa nhân viên' : 'Thêm nhân viên'}
      confirmLabel={staff ? 'Lưu thay đổi' : 'Tạo tài khoản'}
      error={save.error}
      fieldErrors={fieldErrors}
      loading={save.isPending}
      onConfirm={() => save.mutate()}
      onClose={onClose}
    >
      <Field label="Họ tên" maxLength={100} autoComplete="off" {...field('fullName')} />
      <Field label="Số điện thoại" type="tel" autoComplete="off" {...field('phone')} />
      {staff ? (
        <Field label="Email" value={staff.email} disabled hint="Không đổi được email đăng nhập" />
      ) : (
        <>
          <Field label="Email" type="email" autoComplete="off" {...field('email')} />
          {/* Hiện rõ mật khẩu: admin phải chuyển cho nhân viên, và chưa có cách đặt lại nếu gõ nhầm. */}
          <Field label="Mật khẩu ban đầu" autoComplete="off" spellCheck={false} autoCapitalize="none"
            hint="Ít nhất 8 ký tự. Ghi lại để gửi cho nhân viên." {...field('password')} />
        </>
      )}
      <fieldset className="choices" aria-describedby={fieldErrors.positions ? positionsNoteId : undefined}>
        <legend>Vị trí công việc</legend>
        <div className="choices-list">
          {Object.entries(POSITION_LABEL).map(([position, label]) => (
            <label key={position}>
              <input type="checkbox" checked={form.positions.includes(position)}
                aria-invalid={fieldErrors.positions ? true : undefined}
                onChange={(event) => togglePosition(position, event.target.checked)} />
              {label}
            </label>
          ))}
        </div>
        {fieldErrors.positions && <p id={positionsNoteId} className="field-error">{fieldErrors.positions}</p>}
      </fieldset>
    </FormDialog>
  );
}
