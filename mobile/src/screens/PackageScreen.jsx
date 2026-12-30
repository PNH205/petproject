import { Text } from 'react-native';
import { usePackage } from '../api/packages';
import { useAuth } from '../auth/AuthProvider';
import Button from '../components/Button';
import Card, { Fact } from '../components/Card';
import CoverImage from '../components/CoverImage';
import Page from '../components/Page';
import { QueryState } from '../components/States';
import { text } from '../theme';
import { formatDuration, formatMoney } from '../utils/format';
import { PACKAGE_CATEGORY } from '../utils/labels';

export default function PackageScreen({ route, navigation }) {
  const { user, isRestoring } = useAuth();
  const { id } = route.params;
  const query = usePackage(id);

  // Đăng nhập xong tự quay lại màn hình này.
  const book = () => (user ? navigation.navigate('BookingForm', { packageId: id }) : navigation.navigate('Login'));

  return (
    <QueryState query={query}>
      {({ data: pkg }) => (
        <Page refetch={query.refetch} footer={<Button onPress={book} disabled={isRestoring}>Đặt lịch</Button>}>
          <CoverImage image={pkg.coverImage} />
          <Text style={text.soft}>{PACKAGE_CATEGORY[pkg.category]}</Text>
          <Text accessibilityRole="header" style={text.title}>{pkg.name}</Text>
          <Text style={text.title}>{formatMoney(pkg.price)}</Text>
          <Text style={text.body}>{pkg.description}</Text>
          <Card title="Gói gồm có">
            <Fact label="Thời lượng" value={formatDuration(pkg.durationMinutes)} />
            <Fact label="Ảnh đi kèm" value={`${pkg.includedPhotos} ảnh chỉnh sửa`} />
            <Fact label="Ảnh thêm" value={`${formatMoney(pkg.extraPhotoPrice)} mỗi ảnh`} />
            <Fact label="Lượt sửa" value={`${pkg.maxRevisions} lượt`} />
          </Card>
        </Page>
      )}
    </QueryState>
  );
}
