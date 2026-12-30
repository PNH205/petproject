import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useBookingAction, usePaymentQr, usePayments } from '../api/bookings';
import { api } from '../api/client';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card, { Fact } from '../components/Card';
import Dialog from '../components/Dialog';
import Notice from '../components/Notice';
import Page from '../components/Page';
import PermissionDialog from '../components/PermissionDialog';
import { ErrorState, Loading, QueryState } from '../components/States';
import { useToast } from '../components/Toast';
import { colors, text } from '../theme';
import { formatDateTime, formatMoney } from '../utils/format';
import { askToSave, saveToAlbum } from '../utils/gallery';
import { PAYMENT_METHOD, PAYMENT_STATUS, PAYMENT_TYPE } from '../utils/labels';

const QR_RATIO = 540 / 640; // Kích thước ảnh compact2 của VietQR.
const SAVED_WIDTH = 1080;

export default function PaymentScreen({ route }) {
  const { id } = route.params;
  const query = usePayments(id);
  return (
    <QueryState query={query}>
      {({ data: { payments, summary } }) => (
        <Page refetch={query.refetch}>
          {summary.hasPending && <Notice>Đang chờ studio xác nhận khoản bạn đã chuyển. Bạn không cần chuyển thêm.</Notice>}
          {summary.due && <Transfer id={id} due={summary.due} />}
          <Card title="Các khoản đã ghi nhận">
            {payments.length === 0 && <Text style={text.soft}>Chưa có khoản nào.</Text>}
            {payments.map((payment) => <PaymentRow key={payment._id} payment={payment} />)}
          </Card>
        </Page>
      )}
    </QueryState>
  );
}

function Transfer({ id, due }) {
  const query = usePaymentQr(id, due.amount);
  const [confirming, setConfirming] = useState(false);
  const toast = useToast();
  const claim = useBookingAction({
    mutationFn: () => api.post(`/bookings/${id}/payments/claim`),
    success: 'Đã báo cho studio',
    onDone: () => setConfirming(false),
  });

  if (query.error) return <ErrorState error={query.error} onRetry={query.refetch} retrying={query.isFetching} />;
  if (!query.data) return <Loading label="Đang tạo mã thanh toán" />;
  const { type, amount, transferContent, bank, qrUrl } = query.data.data;

  async function copy(value, name) {
    await Clipboard.setStringAsync(String(value));
    toast(`Đã sao chép ${name}`);
  }
  const copyButton = (value, name) => <Button variant="link" onPress={() => copy(value, name)}>Chép</Button>;

  return (
    <Card title={`${PAYMENT_TYPE[type]} ${formatMoney(amount)}`}>
      <QrImage key={qrUrl} url={qrUrl} />
      <Fact label="Ngân hàng" value={bank.id} />
      <Fact label="Số tài khoản" value={bank.accountNo} strong>{copyButton(bank.accountNo, 'số tài khoản')}</Fact>
      <Fact label="Chủ tài khoản" value={bank.accountName} />
      <Fact label="Số tiền" value={formatMoney(amount)} strong>{copyButton(amount, 'số tiền')}</Fact>
      <Fact label="Nội dung" value={transferContent} strong>{copyButton(transferContent, 'nội dung')}</Fact>
      <Text style={text.soft}>Giữ nguyên số tiền và nội dung để studio đối soát nhanh.</Text>
      <Button onPress={() => setConfirming(true)}>Tôi đã chuyển khoản</Button>
      {confirming && (
        <Dialog title="Bạn đã chuyển khoản?" confirmLabel="Đã chuyển" cancelLabel="Chưa" onConfirm={() => claim.mutate()}
          message={`Studio sẽ kiểm tra khoản ${formatMoney(amount)} với nội dung ${transferContent} rồi xác nhận.`}
          onClose={() => setConfirming(false)} loading={claim.isPending} error={claim.error} />
      )}
    </Card>
  );
}

function QrImage({ url }) {
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [denied, setDenied] = useState(false);
  const imageRef = useRef(null);
  const toast = useToast();

  // VietQR trả ảnh SVG, thư viện ảnh của máy không mở được, nên lưu bản chụp PNG.
  async function save() {
    setSaving(true);
    try {
      if (!(await askToSave())) {
        setDenied(true);
        return;
      }
      const options = { format: 'png', result: 'tmpfile', width: SAVED_WIDTH, height: Math.round(SAVED_WIDTH / QR_RATIO) };
      await saveToAlbum(await captureRef(imageRef, options));
      toast('Đã lưu mã QR vào album Photo Studio');
    } catch {
      toast('Không lưu được mã QR, bạn hãy chụp màn hình thay thế', 'error');
    } finally {
      setSaving(false);
    }
  }

  if (status === 'error') {
    return (
      <>
        <Notice tone="error">Không tải được ảnh mã QR. Bạn vẫn chuyển khoản được theo thông tin bên dưới.</Notice>
        <Button variant="secondary" onPress={() => { setStatus('loading'); setAttempt(attempt + 1); }}>Tải lại mã QR</Button>
      </>
    );
  }
  return (
    <>
      <View ref={imageRef} collapsable={false} style={styles.qr}>
        <Image key={attempt} source={url} contentFit="contain" style={styles.qrImage} accessibilityLabel="Mã QR chuyển khoản"
          onLoad={() => setStatus('ready')} onError={() => setStatus('error')} />
      </View>
      <Button variant="secondary" onPress={save} loading={saving} disabled={status !== 'ready'}>Lưu mã QR vào máy</Button>
      {denied && <PermissionDialog onClose={() => setDenied(false)} />}
    </>
  );
}

function PaymentRow({ payment: { type, method, amount, status, reason, createdAt } }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowTitle}>
        <Text style={text.label}>{`${PAYMENT_TYPE[type]} ${formatMoney(amount)}`}</Text>
        <Badge status={status} statuses={PAYMENT_STATUS} />
      </View>
      <Text style={text.soft}>{`${PAYMENT_METHOD[method]}, ${formatDateTime(createdAt)}`}</Text>
      {reason ? <Text style={text.body}>{`Lý do: ${reason}`}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  qr: { width: '100%', maxWidth: 320, aspectRatio: QR_RATIO, alignSelf: 'center', backgroundColor: colors.surface },
  qrImage: { flex: 1 },
  row: { gap: 4, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.line },
  rowTitle: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
});
