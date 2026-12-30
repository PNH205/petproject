import { useState } from 'react';
import { Text } from 'react-native';
import { usePackage } from '../api/packages';
import BookingFields from '../components/BookingFields';
import Button from '../components/Button';
import FormScreen from '../components/FormScreen';
import { QueryState } from '../components/States';
import { text } from '../theme';
import { EMPTY_FORM, validate } from '../utils/bookingForm';

// Nhập yêu cầu chụp. Màn hình xem lại trả lỗi của backend về đây qua route.params.errors.
export default function BookingFormScreen({ route, navigation }) {
  const { packageId, errors: serverErrors } = route.params;
  const query = usePackage(packageId);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  function change(changes) {
    setForm((current) => ({ ...current, ...changes }));
    const cleared = Object.fromEntries(Object.keys(changes).map((name) => [name, undefined]));
    setErrors((current) => ({ ...current, ...cleared }));
    if (serverErrors) navigation.setParams({ errors: { ...serverErrors, ...cleared } });
  }

  function next() {
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length === 0) navigation.navigate('BookingReview', { packageId, form });
  }

  return (
    <QueryState query={query}>
      {({ data: pkg }) => (
        <FormScreen>
          <Text style={text.heading}>{pkg.name}</Text>
          <BookingFields form={form} errors={{ ...serverErrors, ...errors }} onChange={change} />
          <Button onPress={next}>Xem lại yêu cầu</Button>
        </FormScreen>
      )}
    </QueryState>
  );
}
