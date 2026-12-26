import { useRef } from 'react';
import { useAuth } from '../auth/AuthProvider';
import useAuthForm from '../auth/useAuthForm';
import Button from '../components/Button';
import FormScreen from '../components/FormScreen';
import Notice from '../components/Notice';
import TextField from '../components/TextField';

export default function LoginScreen({ navigation }) {
  const { login, endedBy } = useAuth();
  const passwordRef = useRef(null);
  const { field, formError, submit, submitting } = useAuthForm({ email: '', password: '' }, login, () => {
    // Quay lại màn hình đang dở. Khách đã tự bấm quay lại trong lúc chờ thì thôi.
    if (navigation.isFocused()) navigation.goBack();
  });

  return (
    <FormScreen>
      {formError && <Notice tone="error">{formError}</Notice>}
      {!formError && endedBy === 'expired' && <Notice>Phiên đăng nhập đã hết, vui lòng đăng nhập lại.</Notice>}
      <TextField label="Email" {...field('email')} keyboardType="email-address" autoCapitalize="none"
        autoCorrect={false} autoComplete="email" returnKeyType="next" submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()} />
      <TextField label="Mật khẩu" ref={passwordRef} {...field('password')} password autoComplete="current-password"
        returnKeyType="go" onSubmitEditing={submit} />
      <Button onPress={submit} loading={submitting}>Đăng nhập</Button>
      <Button variant="link" onPress={() => navigation.replace('Register')} disabled={submitting}>
        Chưa có tài khoản? Đăng ký
      </Button>
    </FormScreen>
  );
}
