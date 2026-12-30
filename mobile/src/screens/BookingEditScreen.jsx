import { useState } from 'react';
import { useBooking, useBookingAction } from '../api/bookings';
import { api } from '../api/client';
import BookingFields from '../components/BookingFields';
import Button from '../components/Button';
import FormScreen from '../components/FormScreen';
import Notice from '../components/Notice';
import { QueryState } from '../components/States';
import { toForm, toInput, validate } from '../utils/bookingForm';

// Sửa đơn chờ duyệt. Đổi gói thì phải hủy và đặt đơn mới.
export default function BookingEditScreen({ route, navigation }) {
  const query = useBooking(route.params.id);
  return (
    <QueryState query={query}>
      {({ data }) => <EditForm booking={data} onDone={() => navigation.isFocused() && navigation.goBack()} />}
    </QueryState>
  );
}

function EditForm({ booking, onDone }) {
  const [form, setForm] = useState(() => toForm(booking));
  const [errors, setErrors] = useState({});
  const save = useBookingAction({
    mutationFn: () => api.put(`/bookings/${booking._id}`, toInput(form)),
    success: 'Đã lưu thay đổi',
    onDone,
  });
  const serverErrors = save.error?.fieldErrors ?? {};

  function submit() {
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length === 0) save.mutate();
  }

  return (
    <FormScreen>
      {save.error && Object.keys(serverErrors).length === 0 && <Notice tone="error">{save.error.message}</Notice>}
      <BookingFields form={form} errors={{ ...serverErrors, ...errors }}
        onChange={(changes) => setForm((current) => ({ ...current, ...changes }))} />
      <Button onPress={submit} loading={save.isPending}>Lưu thay đổi</Button>
    </FormScreen>
  );
}
