import { useRef } from 'react';
import { useAuth } from '../auth/AuthProvider';
import useAuthForm from '../auth/useAuthForm';
import Button from '../components/Button';
import FormScreen from '../components/FormScreen';
import Notice from '../components/Notice';
import TextField from '../components/TextField';

const EMPTY_FORM = { fullName: '', email: '', phone: '', password: '' };

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const emailRef = useRef(null);
  const phoneRef = useRef(null);
  const passwordRef = useRef(null);
  const { field, formError, submit, submitting } = useAuthForm(EMPTY_FORM, register, () => {
    if (!navigation.isFocused()) return;
    // Đang làm dở ở màn hình khác thì quay lại đó; mở từ một tab thì về Trang chủ (UC01).
    const { routes, index } = navigation.getState();
    if (routes[index - 1]?.name === 'Tabs') navigation.popTo('Tabs', { screen: 'Home' });
    else navigation.goBack();
  });

  return (
    <FormScreen>
      {formError && <Notice tone="error">{formError}</Notice>}
      <TextField label="Họ và tên" {...field('fullName')} autoCapitalize="words" autoComplete="name"
        returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => emailRef.current?.focus()} />
      <TextField label="Email" ref={emailRef} {...field('email')} keyboardType="email-address" autoCapitalize="none"
        autoCorrect={false} autoComplete="email" returnKeyType="next" submitBehavior="submit"
        onSubmitEditing={() => phoneRef.current?.focus()} />
      <TextField label="Số điện thoại" ref={phoneRef} {...field('phone')} keyboardType="phone-pad" autoComplete="tel"
        returnKeyType="next" submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()} />
      <TextField label="Mật khẩu (ít nhất 8 ký tự)" ref={passwordRef} {...field('password')} password
        autoComplete="new-password" returnKeyType="go" onSubmitEditing={submit} />
      <Button onPress={submit} loading={submitting}>Đăng ký</Button>
      <Button variant="link" onPress={() => navigation.replace('Login')} disabled={submitting}>
        Đã có tài khoản? Đăng nhập
      </Button>
    </FormScreen>
  );
}
