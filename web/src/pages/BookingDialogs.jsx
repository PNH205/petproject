import { useState } from 'react';
import { useBookingAction } from '../api/bookings';
import { api } from '../api/client';
import Field from '../components/Field';
import FormDialog from '../components/FormDialog';
import ScheduleFields, { EditorField, useScheduleForm } from './ScheduleFields';

const CLOSE_ACTIONS = {
  reject: {
    title: 'Từ chối đơn', confirmLabel: 'Từ chối đơn', success: 'Đã từ chối đơn',
    description: 'Khách sẽ thấy lý do này. Đơn đã từ chối không mở lại được.',
  },
  cancel: {
    title: 'Hủy đơn', confirmLabel: 'Hủy đơn', success: 'Đã hủy đơn',
    description: 'Khách và ekip sẽ thấy lý do này. Ca làm của ekip bị xóa và đơn không mở lại được.',
  },
};

// action: 'reject' hoặc 'cancel', trùng với đường dẫn API.
export function CloseBookingDialog({ booking, action, onClose }) {
  const { title, description, confirmLabel, success } = CLOSE_ACTIONS[action];
  const [reason, setReason] = useState('');
  const close = useBookingAction({
    mutationFn: () => api.post(`/bookings/${booking._id}/${action}`, { reason }),
    success: `${success} ${booking.code}`,
    onDone: onClose,
  });
  const fieldErrors = close.error?.fieldErrors ?? {};
  return (
    <FormDialog title={`${title} ${booking.code}?`} confirmLabel={confirmLabel} danger wide={false} error={close.error}
      fieldErrors={fieldErrors} loading={close.isPending} onConfirm={() => close.mutate()} onClose={onClose}>
      <p>{description}</p>
      <Field label="Lý do" as="textarea" name="reason" maxLength={500} value={reason} error={fieldErrors.reason}
        onChange={(event) => setReason(event.target.value)} />
    </FormDialog>
  );
}

export function RescheduleDialog({ booking, onClose }) {
  const form = useScheduleForm(booking);
  const reschedule = useBookingAction({
    mutationFn: async () => api.put(`/bookings/${booking._id}/schedule`, form.toPayload()),
    success: `Đã đổi lịch đơn ${booking.code}`,
    onDone: onClose,
  });
  const fieldErrors = reschedule.error?.fieldErrors ?? {};
  return (
    <FormDialog title={`Đổi lịch đơn ${booking.code}`} confirmLabel="Lưu lịch mới" error={reschedule.error} fieldErrors={fieldErrors}
      loading={reschedule.isPending} onConfirm={() => reschedule.mutate()} onClose={onClose}>
      <ScheduleFields form={form} fieldErrors={fieldErrors} />
    </FormDialog>
  );
}

export function ChangeEditorDialog({ booking, onClose }) {
  const [editorId, setEditorId] = useState(booking.editorId);
  const change = useBookingAction({
    mutationFn: () => api.put(`/bookings/${booking._id}/editor`, { editorId }),
    success: 'Đã đổi người chỉnh ảnh',
    onDone: onClose,
  });
  const fieldErrors = change.error?.fieldErrors ?? {};
  return (
    <FormDialog title="Đổi người chỉnh ảnh" confirmLabel="Lưu thay đổi" wide={false} error={change.error} fieldErrors={fieldErrors}
      loading={change.isPending} onConfirm={() => change.mutate()} onClose={onClose}>
      <EditorField value={editorId} onChange={setEditorId} error={fieldErrors.editorId}
        current={{ _id: booking.editorId, ...booking.editor }} />
    </FormDialog>
  );
}
