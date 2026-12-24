import { useId, useState } from 'react';
import { useAvailableStaff, useEditors } from '../api/bookings';
import { ApiError } from '../api/client';
import Button from '../components/Button';
import Field from '../components/Field';
import { formatDateTime } from '../utils/format';
import { CREW_POSITIONS, POSITION_LABEL } from '../utils/labels';
import { fromVnInput, toVnInput } from '../utils/vnInput';

const MINUTE_MS = 60 * 1000;
const SLOT_START = { morning: '08:00', afternoon: '14:00', evening: '18:00' };

// Đơn chưa duyệt: gợi ý theo buổi khách muốn và thời lượng gói. Đơn đã duyệt: lịch hiện tại.
function initialRange({ startAt, endAt, preferredDate, preferredSlot, packageSnapshot }) {
  const start = startAt ? new Date(startAt) : fromVnInput(`${preferredDate}T${SLOT_START[preferredSlot]}`);
  const lengthMs = endAt ? new Date(endAt) - start : packageSnapshot.durationMinutes * MINUTE_MS;
  return { start: toVnInput(start), end: toVnInput(new Date(start.getTime() + lengthMs)), lengthMs };
}

// Dùng chung cho duyệt đơn và đổi lịch. toPayload() báo lỗi cùng dạng với backend khi còn ô bỏ trống.
export function useScheduleForm(booking) {
  const [range, setRange] = useState(() => initialRange(booking));
  const [crew, setCrew] = useState(() =>
    booking.crew.map(({ staffId, position, staff }) => ({ staffId, position, fullName: staff.fullName }))
  );
  const [editorId, setEditorId] = useState(booking.editorId ?? '');
  const startAt = fromVnInput(range.start);
  const endAt = fromVnInput(range.end);

  // Đổi giờ bắt đầu thì giờ kết thúc dời theo, giữ nguyên độ dài buổi chụp.
  function setStart(start) {
    const date = fromVnInput(start);
    setRange({ ...range, start, end: date ? toVnInput(new Date(date.getTime() + range.lengthMs)) : range.end });
  }

  function setEnd(end) {
    const lengthMs = fromVnInput(end) - startAt;
    setRange({ ...range, end, lengthMs: startAt && lengthMs > 0 ? lengthMs : range.lengthMs });
  }

  function toPayload() {
    const missing = [
      !startAt && { field: 'startAt', message: 'Chọn ngày và giờ bắt đầu' },
      !endAt && { field: 'endAt', message: 'Chọn ngày và giờ kết thúc' },
      !editorId && { field: 'editorId', message: 'Chọn người chỉnh ảnh' },
    ].filter(Boolean);
    if (missing.length) throw new ApiError(400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ', missing);
    return {
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      crew: crew.map(({ staffId, position }) => ({ staffId, position })),
      editorId,
    };
  }

  return { booking, range, startAt, endAt, setStart, setEnd, crew, setCrew, editorId, setEditorId, toPayload };
}

// current là người đang phụ trách, có thể đã bị khóa nên không còn trong danh sách.
export function EditorField({ value, onChange, error, current }) {
  const editors = useEditors();
  const missing = current && editors.data && !editors.data.some((e) => e._id === current._id);
  return (
    <Field label="Người chỉnh ảnh" as="select" name="editorId" value={value} onChange={(event) => onChange(event.target.value)}
      error={error ?? editors.error?.message} hint={editors.isPending ? 'Đang tải danh sách' : undefined}>
      <option value="" disabled>Chọn người chỉnh ảnh</option>
      {missing && <option value={current._id} disabled>{current.fullName} (không còn hoạt động)</option>}
      {editors.data?.map((e) => <option key={e._id} value={e._id}>{e.fullName}</option>)}
    </Field>
  );
}

function CrewField({ form, error }) {
  const { crew, setCrew, startAt, endAt, booking } = form;
  const noteId = useId();
  const available = useAvailableStaff({ startAt, endAt, excludeBookingId: booking._id });
  const staff = available.data?.data;
  const freeIds = new Set(staff?.map((s) => s._id));
  // Người đã chọn mà vừa bận vẫn được giữ lại và báo rõ, không tự bỏ khỏi biểu mẫu.
  const isBusy = (member) => Boolean(staff) && !freeIds.has(member.staffId);
  const busyNames = crew.filter(isBusy).map((m) => m.fullName);
  const message = error ?? (busyNames.length ? `Không rảnh trong khung giờ này: ${busyNames.join(', ')}` : null);

  const toggle = (member, checked) =>
    setCrew(checked ? [...crew, member] : crew.filter((m) => m.staffId !== member.staffId));

  function optionsOf(position) {
    const free = (staff ?? [])
      .filter((s) => s.positions.includes(position))
      .map((s) => ({ staffId: s._id, position, fullName: s.fullName }));
    const chosen = crew.filter((m) => m.position === position && !free.some((f) => f.staffId === m.staffId));
    return [...chosen, ...free];
  }

  return (
    <div className="crew" aria-busy={available.isFetching || undefined}>
      {CREW_POSITIONS.map((position) => {
        const options = optionsOf(position);
        return (
          <fieldset key={position} className="choices" aria-describedby={message ? noteId : undefined}>
            <legend>{POSITION_LABEL[position]}</legend>
            <div className="choices-list">
              {options.map((member) => {
                const chosen = crew.find((m) => m.staffId === member.staffId);
                const elsewhere = chosen && chosen.position !== position;
                return (
                  <label key={member.staffId}>
                    <input type="checkbox" name={`crew-${position}`} checked={chosen?.position === position} disabled={elsewhere}
                      aria-invalid={error || (chosen && !elsewhere && isBusy(member)) ? true : undefined}
                      onChange={(event) => toggle(member, event.target.checked)} />
                    <span>
                      {member.fullName}
                      {elsewhere && ` (đã chọn làm ${POSITION_LABEL[chosen.position].toLowerCase()})`}
                      {isBusy(member) && ' (bận)'}
                    </span>
                  </label>
                );
              })}
              {staff && !options.length && <span className="field-hint">Không có ai rảnh</span>}
            </div>
          </fieldset>
        );
      })}
      {available.isLoading && <p className="field-hint" role="status">Đang tìm nhân viên rảnh</p>}
      {available.isError && !available.isFetching && (
        <div className="field-error" role="alert">
          <p>Không tải được danh sách nhân viên rảnh: {available.error.message}</p>
          <Button variant="secondary" onClick={() => available.refetch()}>Thử lại</Button>
        </div>
      )}
      {!(startAt && endAt && endAt > startAt) && <p className="field-hint">Chọn khung giờ hợp lệ để xem ai rảnh.</p>}
      {message && <p id={noteId} className="field-error">{message}</p>}
    </div>
  );
}

// Trình duyệt tiếng Anh hiện tháng trước ngày, nên ghi lại rõ ràng theo kiểu Việt Nam.
const timeHint = (date) => (date ? `${formatDateTime(date)}, giờ Việt Nam` : 'Giờ Việt Nam');

export default function ScheduleFields({ form, fieldErrors }) {
  const { booking, range } = form;
  const time = { type: 'datetime-local', max: '9999-12-31T23:59' };
  const crewError = Object.entries(fieldErrors).find(([field]) => field.split('.')[0] === 'crew')?.[1];
  return (
    <>
      <div className="field-row">
        <Field label="Bắt đầu" name="startAt" {...time} value={range.start} error={fieldErrors.startAt}
          hint={timeHint(form.startAt)} onChange={(event) => form.setStart(event.target.value)} />
        <Field label="Kết thúc" name="endAt" {...time} value={range.end} error={fieldErrors.endAt}
          hint={timeHint(form.endAt)} onChange={(event) => form.setEnd(event.target.value)} />
      </div>
      <CrewField form={form} error={crewError} />
      <EditorField value={form.editorId} onChange={form.setEditorId} error={fieldErrors.editorId}
        current={booking.editorId ? { _id: booking.editorId, ...booking.editor } : null} />
    </>
  );
}
