import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, text } from '../theme';

const STEPS = ['Đã gửi yêu cầu', 'Đã xác nhận lịch', 'Đã chụp', 'Chọn ảnh', 'Chỉnh sửa', 'Duyệt album', 'Bàn giao'];

// Số bước đã xong và lời giải thích cho bước đang chờ, theo trạng thái đơn.
// waiting thay cho tên bước khi tên đó nghe như việc đã xong.
const PROGRESS = {
  pending: { done: 1, waiting: 'Chờ xác nhận lịch', hint: 'Studio đang xem yêu cầu và xếp ekip.' },
  confirmed: { done: 2, waiting: 'Chờ đến buổi chụp', hint: 'Hẹn gặp bạn tại buổi chụp.' },
  shot: { done: 3, hint: 'Studio đang chuẩn bị album để bạn chọn ảnh.' },
  selecting: { done: 3, hint: 'Album nháp đã sẵn sàng, mời bạn chọn ảnh cần chỉnh.' },
  editing: { done: 4, hint: 'Studio đang chỉnh các ảnh bạn đã chọn.' },
  reviewing: { done: 5, hint: 'Album đã chỉnh xong, mời bạn xem và xác nhận.' },
  approved: { done: 6, hint: 'Studio đang chuẩn bị bàn giao ảnh.' },
  delivered: { done: 7 },
};

function toSteps({ status, closeReason, revisionCount, packageSnapshot, payment }) {
  if (status === 'rejected' || status === 'cancelled') {
    const label = status === 'rejected' ? 'Studio đã từ chối' : 'Đơn đã hủy';
    return [{ label: STEPS[0], state: 'done' }, { label, state: 'closed', hint: closeReason && `Lý do: ${closeReason}` }];
  }
  const { done, waiting } = PROGRESS[status];
  let { hint } = PROGRESS[status];
  if (status === 'editing' && revisionCount > 0) {
    hint = `Studio đang sửa theo yêu cầu của bạn. Đã dùng ${revisionCount}/${packageSnapshot.maxRevisions} lượt sửa.`;
  }
  if (status === 'approved' && payment.remaining > 0) hint = 'Studio sẽ bàn giao ảnh sau khi nhận đủ tiền.';
  return STEPS.map((label, index) => {
    if (index < done) return { label, state: 'done' };
    if (index > done) return { label, state: 'next' };
    return { label: waiting ?? label, state: 'current', hint };
  });
}

const ICONS = {
  done: { name: 'checkmark-circle', color: '#1b5e34', note: 'đã xong' },
  current: { name: 'radio-button-on', color: colors.ink, note: 'đang thực hiện' },
  next: { name: 'ellipse-outline', color: colors.controlLine, note: 'chưa tới' },
  closed: { name: 'close-circle', color: colors.danger, note: 'đã dừng' },
};

export default function Timeline({ booking }) {
  return toSteps(booking).map(({ label, state, hint }) => (
    <View key={label} accessible accessibilityLabel={`${label}, ${ICONS[state].note}. ${hint ?? ''}`} style={styles.step}>
      <Ionicons name={ICONS[state].name} color={ICONS[state].color} size={24} />
      <View style={styles.content}>
        <Text style={[text.body, state === 'next' && styles.next, state === 'current' && styles.current]}>{label}</Text>
        {hint && <Text style={text.soft}>{hint}</Text>}
      </View>
    </View>
  ));
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', gap: 12 },
  content: { flex: 1 },
  next: { color: colors.inkSoft },
  current: { fontWeight: '700' },
});
