import { useState } from 'react';
import { useBookingAction, usePayments } from '../api/bookings';
import { api } from '../api/client';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import ErrorNotice from '../components/ErrorNotice';
import Field from '../components/Field';
import FormDialog from '../components/FormDialog';
import { QueryState } from '../components/States';
import StatusBadge from '../components/StatusBadge';
import Table from '../components/Table';
import { formatDateTime, formatMoney } from '../utils/format';
import { PAYMENT_METHOD, PAYMENT_STATUS, PAYMENT_TYPE } from '../utils/labels';
import { ReasonDialog } from './BookingDialogs';

const COLLECTING = ['confirmed', 'shot', 'selecting', 'editing', 'reviewing', 'approved'];

const describe = (payment) => `${PAYMENT_TYPE[payment.type].toLowerCase()} ${formatMoney(payment.amount)}`;

// Số tiền hoàn tối đa: đơn đã bàn giao chỉ được hoàn phần khách trả dư.
const refundLimit = (status, { paid, overpaid }) => {
  if (status === 'delivered') return overpaid;
  return COLLECTING.includes(status) || status === 'cancelled' ? paid : 0;
};

const typesFor = (status, summary) => [
  ...(COLLECTING.includes(status) ? ['deposit', 'payment'] : []),
  ...(refundLimit(status, summary) > 0 ? ['refund'] : []),
];

function RecordPaymentDialog({ booking, summary, types, onClose }) {
  const limit = refundLimit(booking.status, summary);
  // Số tiền gợi ý theo loại khoản; admin sửa được.
  const suggest = (type) => {
    if (type === 'refund') return String(summary.overpaid || limit);
    if (type === 'deposit') return summary.due?.type === 'deposit' ? String(summary.due.amount) : '';
    return summary.remaining ? String(summary.remaining) : '';
  };
  const [form, setForm] = useState(() => {
    const type = types.includes(summary.due?.type) ? summary.due.type : (types.find((t) => t !== 'deposit') ?? types[0]);
    return { type, method: 'cash', amount: suggest(type), note: '' };
  });
  const amount = /^\d+$/.test(form.amount) ? Number(form.amount) : null;
  const record = useBookingAction({
    mutationFn: () => api.post(`/bookings/${booking._id}/payments`, form),
    success: `Đã ghi ${PAYMENT_TYPE[form.type].toLowerCase()} ${formatMoney(amount)} cho đơn ${booking.code}`,
    onDone: onClose,
  });
  const fieldErrors = record.error?.fieldErrors ?? {};
  const field = (name) => ({
    name, value: form[name], error: fieldErrors[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
  });

  function amountHint() {
    if (amount === null) return 'Đơn vị đồng, chỉ nhập chữ số';
    if (form.type === 'refund') return `${formatMoney(amount)}, hoàn tối đa ${formatMoney(limit)}`;
    if (amount > summary.remaining) return `${formatMoney(amount)}, nhiều hơn số còn thiếu ${formatMoney(summary.remaining)}`;
    return formatMoney(amount);
  }

  return (
    <FormDialog title={`Ghi khoản tiền cho đơn ${booking.code}`} confirmLabel={amount ? `Ghi ${formatMoney(amount)}` : 'Ghi khoản tiền'} wide={false}
      error={record.error} fieldErrors={fieldErrors} loading={record.isPending} onConfirm={() => record.mutate()} onClose={onClose}>
      <Field label="Loại khoản" as="select" {...field('type')}
        onChange={(event) => setForm({ ...form, type: event.target.value, amount: suggest(event.target.value) })}>
        {types.map((type) => <option key={type} value={type}>{PAYMENT_TYPE[type]}</option>)}
      </Field>
      <Field label="Hình thức" as="select" {...field('method')}>
        {Object.entries(PAYMENT_METHOD).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </Field>
      <Field label="Số tiền" inputMode="numeric" autoComplete="off" maxLength={13} hint={amountHint()} {...field('amount')} />
      <Field label="Ghi chú (không bắt buộc)" maxLength={500} autoComplete="off" {...field('note')} />
    </FormDialog>
  );
}

function ConfirmPaymentDialog({ booking, payment, onClose }) {
  const confirm = useBookingAction({
    mutationFn: () => api.post(`/payments/${payment._id}/confirm`),
    success: `Đã xác nhận ${describe(payment)} của đơn ${booking.code}`,
    onDone: onClose,
  });
  return (
    <ConfirmDialog open title={`Đã nhận ${formatMoney(payment.amount)}?`} confirmLabel="Đã nhận tiền" loading={confirm.isPending}
      onConfirm={() => confirm.mutate()} onClose={onClose}>
      <p>Xác nhận {describe(payment)} của đơn {booking.code} đã vào tài khoản studio. Khách sẽ nhận thông báo.</p>
      {confirm.error && <ErrorNotice error={confirm.error} />}
    </ConfirmDialog>
  );
}

// Hai thao tác trên một khoản đều bắt buộc lý do. Khóa trùng với đường dẫn API.
const REVIEW_ACTIONS = {
  reject: {
    title: 'Từ chối', confirmLabel: 'Từ chối khoản này', success: 'Đã từ chối',
    description: 'Khách sẽ thấy lý do này và có thể báo chuyển khoản lại.',
  },
  void: {
    title: 'Hủy', confirmLabel: 'Hủy khoản này', success: 'Đã hủy',
    description: 'Khoản này không còn được tính vào số đã trả nhưng vẫn hiện trong danh sách. Dùng khi ghi nhầm; nếu trả tiền lại cho khách thì ghi khoản hoàn tiền.',
  },
};

function ReviewDialog({ booking, payment, action, onClose }) {
  const { title, success, ...rest } = REVIEW_ACTIONS[action];
  const subject = `${describe(payment)} của đơn ${booking.code}`;
  return (
    <ReasonDialog {...rest} title={`${title} ${subject}?`} success={`${success} ${subject}`} path={`/payments/${payment._id}/${action}`} onClose={onClose} />
  );
}

function Totals({ summary }) {
  const items = [
    ['Tổng tiền', summary.total],
    ['Đã trả', summary.paid],
    summary.overpaid ? ['Trả dư', summary.overpaid] : ['Còn thiếu', summary.remaining, summary.remaining > 0],
  ];
  return (
    <dl className="totals">
      {items.map(([label, amount, due]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className={due ? 'is-due' : undefined}>{formatMoney(amount)}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function BookingPaymentsTab({ booking }) {
  const query = usePayments(booking._id);
  const [dialog, setDialog] = useState(null); // { type: 'record' | 'confirm' | 'reject' | 'void', payment }
  const closeDialog = () => setDialog(null);

  const columns = [
    { key: 'createdAt', header: 'Thời gian', render: (p) => <span className="nowrap">{formatDateTime(p.createdAt)}</span> },
    {
      key: 'type',
      header: 'Khoản',
      render: (p) => (
        <>
          <p>{PAYMENT_TYPE[p.type]}, {PAYMENT_METHOD[p.method].toLowerCase()}</p>
          {p.note && <p className="cell-note">{p.note}</p>}
          {p.reason && <p className="cell-note">Lý do: {p.reason}</p>}
        </>
      ),
    },
    {
      key: 'amount', header: 'Số tiền', align: 'right',
      render: (p) => <span className="nowrap">{p.type === 'refund' && '−'}{formatMoney(p.amount)}</span>,
    },
    // Khoản hoàn tiền là tiền đi ra nên không ghi "Đã nhận".
    {
      key: 'status', header: 'Trạng thái',
      render: (p) => p.type === 'refund' && p.status === 'confirmed'
        ? <span className="badge badge-blue">Đã hoàn</span>
        : <StatusBadge status={p.status} statuses={PAYMENT_STATUS} />,
    },
    {
      key: 'actions', header: 'Thao tác', align: 'right',
      render: (p) => p.status === 'confirmed' && booking.status !== 'delivered' && (
        <Button variant="secondary" aria-label={`Hủy khoản ${describe(p)}`} onClick={() => setDialog({ type: 'void', payment: p })}>Hủy khoản</Button>
      ),
    },
  ];

  return (
    <QueryState query={query}>
      {({ data: { payments, summary } }) => {
        const pending = payments.find((p) => p.status === 'pending');
        const types = typesFor(booking.status, summary);
        return (
          <div className="payments">
            {pending && (
              <section className="panel panel-pending">
                <h2>Khách báo đã chuyển khoản {formatMoney(pending.amount)}</h2>
                <p>
                  {PAYMENT_TYPE[pending.type]}, báo lúc {formatDateTime(pending.createdAt)}. Kiểm tra tài khoản ngân hàng, nội dung chuyển khoản
                  là <strong>{booking.code.replace('-', '')}</strong>.
                </p>
                <div className="panel-actions">
                  <Button variant="secondary" onClick={() => setDialog({ type: 'reject', payment: pending })}>Từ chối</Button>
                  <Button onClick={() => setDialog({ type: 'confirm', payment: pending })}>Đã nhận tiền</Button>
                </div>
              </section>
            )}
            <section className="panel">
              <div className="panel-head">
                <Totals summary={summary} />
                {types.length > 0 && <Button variant={pending ? 'secondary' : 'primary'} onClick={() => setDialog({ type: 'record' })}>Ghi khoản tiền</Button>}
              </div>
              {summary.due?.type === 'deposit' && <p className="notice">Khách chưa đặt cọc. Mức cọc đề nghị là {formatMoney(summary.due.amount)}.</p>}
            </section>
            {payments.length > 0 ? (
              <Table caption="Các khoản tiền của đơn" columns={columns} rows={payments} />
            ) : (
              <p className="work-empty">Chưa có khoản tiền nào.</p>
            )}
            {dialog?.type === 'record' && <RecordPaymentDialog booking={booking} summary={summary} types={types} onClose={closeDialog} />}
            {dialog?.type === 'confirm' && <ConfirmPaymentDialog booking={booking} payment={dialog.payment} onClose={closeDialog} />}
            {(dialog?.type === 'reject' || dialog?.type === 'void') && (
              <ReviewDialog booking={booking} payment={dialog.payment} action={dialog.type} onClose={closeDialog} />
            )}
          </div>
        );
      }}
    </QueryState>
  );
}
