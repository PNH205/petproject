import { StyleSheet, Text } from 'react-native';
import { BOOKING_STATUS } from '../utils/labels';

const TONES = {
  amber: { backgroundColor: '#fcf0d9', color: '#704705' },
  blue: { backgroundColor: '#e0ecf8', color: '#194f80' },
  violet: { backgroundColor: '#ede6f8', color: '#573391' },
  green: { backgroundColor: '#def1e4', color: '#1b5e34' },
  gray: { backgroundColor: '#e6eae9', color: '#4b5654' },
};

// statuses: bảng nhãn trong labels.js, mặc định là trạng thái đơn.
export default function Badge({ status, statuses = BOOKING_STATUS }) {
  const { label, tone } = statuses[status] ?? { label: status, tone: 'gray' };
  return <Text style={[styles.badge, TONES[tone]]}>{label}</Text>;
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, overflow: 'hidden', fontSize: 13, fontWeight: '600' },
});
