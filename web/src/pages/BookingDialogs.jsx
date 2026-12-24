import { useState } from 'react';
import { useBookingAction } from '../api/bookings';
import { api } from '../api/client';
import ConfirmDialog from '../components/ConfirmDialog';
import ErrorNotice from '../components/ErrorNotice';
import Field from '../components/Field';
import FormDialog from '../components/FormDialog';
import { formatDateTime, formatMoney } from '../utils/format';
import ScheduleFields, { EditorField, useScheduleForm } from './ScheduleFields';

const REASON_ACTIONS = {
  reject: {
    title: 'Từ chối đơn', confirmLabel: 'Từ chối đơn', success: 'Đã từ chối đơn',
    description: 'Khách sẽ thấy lý do này. Đơn đã từ chối không mở lại được.',
  },
  'reopen-selection': {
    title: 'Mở lại chọn ảnh cho đơn', confirmLabel: 'Mở lại', success: 'Đã mở lại chọn ảnh cho đơn',
    description: 'Khách chọn lại được ảnh và sẽ thấy lý do này. Các ảnh đã chọn vẫn được giữ.',
  },
  cancel: {
    title: 'Hủy đơn', confirmLabel: 'Hủy đơn', success: 'Đã hủy đơn',
    description: 'Khách và ekip sẽ thấy lý do này. Ca làm của ekip bị xóa và đơn không mở lại được.',
  },
};

// Các bước không quay lại được nên phải xác nhận. Khóa trùng với đường dẫn API.
const STEP_ACTIONS = {
  'mark-shot': {
    title: 'Đánh dấu đã chụp xong?', confirmLabel: 'Đã chụp xong', success: 'Đã đánh dấu chụp xong đơn',
    describe: (b) => `Buổi chụp bắt đầu lúc ${formatDateTime(b.startAt)}. Sau bước này đơn không đổi lịch hay hủy được nữa.`,
  },
  'publish-draft': {
    title: 'Gửi album cho khách?', confirmLabel: 'Gửi album', success: 'Đã gửi album nháp của đơn',
    describe: () => 'Khách bắt đầu chọn ảnh ngay. Sau bước này không thêm hay xóa ảnh được nữa.',
  },
  'publish-final': {
    title: 'Gửi album hoàn thiện?', confirmLabel: 'Gửi album', success: 'Đã gửi album hoàn thiện của đơn',
    describe: () => 'Khách sẽ duyệt album. Chỉ thay được bản chỉnh nếu khách yêu cầu sửa.',
  },
  deliver: {
    title: 'Bàn giao album?', confirmLabel: 'Bàn giao', success: 'Đã bàn giao đơn',
    describe: ({ code, payment }) =>
      `Đơn ${code} đã thu ${formatMoney(payment.paid)} trên tổng ${formatMoney(payment.total)}${
        payment.overpaid ? `, khách trả dư ${formatMoney(payment.overpaid)}` : ''
      }. Khách tải được ảnh chất lượng cao ngay. Sau bước này không ghi thu hay hủy khoản tiền được nữa.`,
  },
};

export function StepDialog({ booking, action, onClose }) {
  const { title, confirmLabel, success, describe } = STEP_ACTIONS[action];
  const step = useBookingAction({
    mutationFn: () => api.post(`/bookings/${booking._id}/${action}`),
    success: `${success} ${booking.code}`,
    onDone: onClose,
  });
  return (
    <ConfirmDialog open title={title} confirmLabel={confirmLabel} loading={step.isPending} onConfirm={() => step.mutate()} onClose={onClose}>
      <p>{describe(booking)}</p>
      {step.error && <ErrorNotice error={step.error} />}
    </ConfirmDialog>
  );
}

// Thao tác bắt buộc có lý do, gửi POST đến path.
export function ReasonDialog({ title, description, confirmLabel, success, path, onClose }) {
  const [reason, setReason] = useState('');
  const close = useBookingAction({
    mutationFn: () => api.post(path, { reason }),
    success,
    onDone: onClose,
  });
  const fieldErrors = close.error?.fieldErrors ?? {};
  return (
    <FormDialog title={title} confirmLabel={confirmLabel} danger wide={false} error={close.error}
      fieldErrors={fieldErrors} loading={close.isPending} onConfirm={() => close.mutate()} onClose={onClose}>
      <p>{description}</p>
      <Field label="Lý do" as="textarea" name="reason" maxLength={500} value={reason} error={fieldErrors.reason}
        onChange={(event) => setReason(event.target.value)} />
    </FormDialog>
  );
}

// action: khóa của REASON_ACTIONS, trùng với đường dẫn API.
export function BookingReasonDialog({ booking, action, onClose }) {
  const { title, success, ...rest } = REASON_ACTIONS[action];
  return (
    <ReasonDialog {...rest} title={`${title} ${booking.code}?`} success={`${success} ${booking.code}`}
      path={`/bookings/${booking._id}/${action}`} onClose={onClose} />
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
