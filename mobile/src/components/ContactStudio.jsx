import { Linking, Text } from 'react-native';
import { text } from '../theme';
import Button from './Button';

const PHONE = process.env.EXPO_PUBLIC_STUDIO_PHONE?.trim();

// Nút gọi studio; bản build chưa khai báo số điện thoại thì chỉ hiện lời nhắc.
export default function ContactStudio() {
  if (!PHONE) return <Text style={text.soft}>Vui lòng liên hệ trực tiếp với studio.</Text>;
  return <Button variant="secondary" onPress={() => Linking.openURL(`tel:${PHONE}`)}>{`Gọi studio ${PHONE}`}</Button>;
}
