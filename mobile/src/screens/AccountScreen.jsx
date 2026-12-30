import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../auth/AuthProvider';
import SignedIn from '../auth/SignedIn';
import Button from '../components/Button';
import Notice from '../components/Notice';
import { colors, radius, text } from '../theme';

export default function AccountScreen(props) {
  return (
    <SignedIn prompt="Đăng nhập để xem tài khoản của bạn.">
      <Profile {...props} />
    </SignedIn>
  );
}

function Profile({ navigation }) {
  const { user, reloadUser, logout } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  async function refresh() {
    setRefreshing(true);
    const result = await reloadUser();
    setError(result.error);
    setRefreshing(false);
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      {error && <Notice tone="error">{error.message}</Notice>}
      <View style={styles.card}>
        <Text style={text.heading}>{user.fullName}</Text>
        <Text style={text.soft}>{user.email}</Text>
        <Text style={text.soft}>{user.phone}</Text>
      </View>
      <Button variant="secondary" onPress={() => navigation.navigate('ProfileEdit')}>Sửa hồ sơ</Button>
      <Button variant="secondary" onPress={() => navigation.navigate('Password')}>Đổi mật khẩu</Button>
      <Button variant="secondary" onPress={logout}>Đăng xuất</Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 20, gap: 16 },
  card: {
    padding: 16,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius,
    backgroundColor: colors.surface,
  },
});
