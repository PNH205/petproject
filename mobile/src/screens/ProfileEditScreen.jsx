import { useRef } from 'react';
import { useAuth } from '../auth/AuthProvider';
import useAuthForm from '../auth/useAuthForm';
import Button from '../components/Button';
import FormScreen from '../components/FormScreen';
import Notice from '../components/Notice';
import TextField from '../components/TextField';
import { useToast } from '../components/Toast';

export default function ProfileEditScreen({ navigation }) {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const phoneRef = useRef(null);
  const { field, formError, submit, submitting } = useAuthForm(
    { fullName: user.fullName, phone: user.phone },
    updateProfile,
    () => {
      toast('Đã lưu hồ sơ');
      if (navigation.isFocused()) navigation.goBack();
    }
  );

  return (
    <FormScreen>
      {formError && <Notice tone="error">{formError}</Notice>}
      <TextField label="Họ và tên" {...field('fullName')} autoCapitalize="words" autoComplete="name"
        returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => phoneRef.current?.focus()} />
      <TextField label="Số điện thoại" ref={phoneRef} {...field('phone')} keyboardType="phone-pad" autoComplete="tel"
        returnKeyType="done" onSubmitEditing={submit} />
      <Button onPress={submit} loading={submitting}>Lưu hồ sơ</Button>
    </FormScreen>
  );
}
