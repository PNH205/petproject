import { useRef } from 'react';
import { api } from '../api/client';
import useAuthForm from '../auth/useAuthForm';
import Button from '../components/Button';
import FormScreen from '../components/FormScreen';
import Notice from '../components/Notice';
import TextField from '../components/TextField';
import { useToast } from '../components/Toast';

const EMPTY_FORM = { currentPassword: '', newPassword: '' };
const changePassword = (form) => api.put('/auth/password', form);

export default function PasswordScreen({ navigation }) {
  const toast = useToast();
  const newPasswordRef = useRef(null);
  const { field, formError, submit, submitting } = useAuthForm(EMPTY_FORM, changePassword, () => {
    toast('Đã đổi mật khẩu');
    if (navigation.isFocused()) navigation.goBack();
  });

  return (
    <FormScreen>
      {formError && <Notice tone="error">{formError}</Notice>}
      <TextField label="Mật khẩu hiện tại" {...field('currentPassword')} password autoComplete="current-password"
        returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => newPasswordRef.current?.focus()} />
      <TextField label="Mật khẩu mới (ít nhất 8 ký tự)" ref={newPasswordRef} {...field('newPassword')} password
        autoComplete="new-password" returnKeyType="go" onSubmitEditing={submit} />
      <Button onPress={submit} loading={submitting}>Đổi mật khẩu</Button>
    </FormScreen>
  );
}
