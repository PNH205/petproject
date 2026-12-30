import { useState } from 'react';
import { KeyboardAvoidingView, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, text } from '../theme';
import Button from './Button';
import Notice from './Notice';
import TextField from './TextField';

// Hộp thoại xác nhận. Đang gửi (loading) thì không đóng được; error hiện ngay trong hộp.
export default function Dialog({ title, message, children, confirmLabel, cancelLabel = 'Đóng', onConfirm, onClose, loading = false, disabled, error }) {
  const close = () => !loading && onClose();
  return (
    <Modal transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
        <View style={styles.box} accessibilityViewIsModal>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <Text accessibilityRole="header" style={text.heading}>{title}</Text>
            {message && <Text style={text.body}>{message}</Text>}
            {error && <Notice tone="error">{error.message}</Notice>}
            {children}
            <View style={styles.actions}>
              {confirmLabel && <Button onPress={onConfirm} loading={loading} disabled={disabled}>{confirmLabel}</Button>}
              <Button variant="secondary" onPress={close} disabled={loading}>{cancelLabel}</Button>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Hộp thoại nhập một đoạn chữ. required: phải nhập mới gửi được.
export function PromptDialog({ label, initial = '', required = true, onConfirm, maxLength = 500, ...props }) {
  const [value, setValue] = useState(initial);
  return (
    <Dialog {...props} disabled={required && !value.trim()} onConfirm={() => onConfirm(value.trim())}>
      <TextField label={label} value={value} onChangeText={setValue} multiline maxLength={maxLength} />
    </Dialog>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(20, 28, 27, 0.6)' },
  box: { maxHeight: '90%', borderRadius: 10, backgroundColor: colors.surface },
  content: { padding: 20, gap: 14 },
  actions: { gap: 10 },
});
