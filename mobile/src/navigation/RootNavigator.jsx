import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNotifications } from '../api/notifications';
import SignedIn from '../auth/SignedIn';
import AccountScreen from '../screens/AccountScreen';
import AlbumPhotoScreen from '../screens/AlbumPhotoScreen';
import AlbumScreen from '../screens/AlbumScreen';
import BookingEditScreen from '../screens/BookingEditScreen';
import BookingFormScreen from '../screens/BookingFormScreen';
import BookingReviewScreen from '../screens/BookingReviewScreen';
import BookingScreen from '../screens/BookingScreen';
import BookingsScreen from '../screens/BookingsScreen';
import DeliveryPhotoScreen from '../screens/DeliveryPhotoScreen';
import DeliveryScreen from '../screens/DeliveryScreen';
import HomeScreen from '../screens/HomeScreen';
import LoginScreen from '../screens/LoginScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import PackageScreen from '../screens/PackageScreen';
import PasswordScreen from '../screens/PasswordScreen';
import PaymentScreen from '../screens/PaymentScreen';
import ProfileEditScreen from '../screens/ProfileEditScreen';
import RegisterScreen from '../screens/RegisterScreen';
import SelectionPhotoScreen from '../screens/SelectionPhotoScreen';
import SelectionReviewScreen from '../screens/SelectionReviewScreen';
import SelectionScreen from '../screens/SelectionScreen';
import { colors } from '../theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.ink,
    background: colors.paper,
    card: colors.surface,
    text: colors.ink,
    border: colors.line,
  },
};

// Mặc định là 49 với chữ cỡ 10, quá thấp nên cắt mất phần dưới của chữ có dấu.
const TAB_BAR_HEIGHT = 60;

const tabIcon = (name) => ({ focused, color, size }) => (
  <Ionicons name={focused ? name : `${name}-outline`} color={color} size={size} />
);

function Tabs() {
  const insets = useSafeAreaInsets();
  const unread = useNotifications().data?.meta.unread;
  const screenOptions = {
    tabBarInactiveTintColor: colors.inkSoft,
    tabBarStyle: { height: TAB_BAR_HEIGHT + insets.bottom },
    tabBarLabelStyle: { fontSize: 12 },
  };
  return (
    <Tab.Navigator screenOptions={screenOptions}>
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Trang chủ', tabBarIcon: tabIcon('home') }} />
      <Tab.Screen name="Bookings" component={BookingsScreen}
        options={{ title: 'Đơn của tôi', tabBarIcon: tabIcon('camera') }} />
      <Tab.Screen name="Notifications" component={NotificationsScreen}
        options={{ title: 'Thông báo', tabBarIcon: tabIcon('notifications'), tabBarBadge: unread > 99 ? '99+' : unread || undefined }} />
      <Tab.Screen name="Account" component={AccountScreen}
        options={{ title: 'Tài khoản', tabBarIcon: tabIcon('person') }} />
    </Tab.Navigator>
  );
}

// Hết phiên khi đang mở các màn hình của đơn thì mời đăng nhập lại ngay tại chỗ.
const RequireLogin = ({ children }) => <SignedIn prompt="Đăng nhập lại để tiếp tục.">{children}</SignedIn>;

// Màn hình mở đè lên bốn tab khai báo trong Stack.
export default function RootNavigator() {
  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator>
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="Package" component={PackageScreen} options={{ title: 'Gói chụp' }} />
        <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Đăng nhập' }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Đăng ký' }} />
        <Stack.Group screenLayout={RequireLogin}>
          <Stack.Screen name="BookingForm" component={BookingFormScreen} options={{ title: 'Đặt lịch' }} />
          <Stack.Screen name="BookingReview" component={BookingReviewScreen} options={{ title: 'Xem lại yêu cầu' }} />
          <Stack.Screen name="Booking" component={BookingScreen} options={{ title: 'Chi tiết đơn' }} />
          <Stack.Screen name="BookingEdit" component={BookingEditScreen} options={{ title: 'Sửa yêu cầu' }} />
          <Stack.Screen name="Payment" component={PaymentScreen} options={{ title: 'Thanh toán' }} />
          <Stack.Screen name="Selection" component={SelectionScreen} options={{ title: 'Chọn ảnh' }} />
          <Stack.Screen name="SelectionPhoto" component={SelectionPhotoScreen} options={{ title: 'Xem ảnh' }} />
          <Stack.Screen name="SelectionReview" component={SelectionReviewScreen} options={{ title: 'Xem lại danh sách' }} />
          <Stack.Screen name="Album" component={AlbumScreen} options={{ title: 'Duyệt album' }} />
          <Stack.Screen name="AlbumPhoto" component={AlbumPhotoScreen} options={{ title: 'Xem ảnh' }} />
          <Stack.Screen name="Delivery" component={DeliveryScreen} options={{ title: 'Ảnh bàn giao' }} />
          <Stack.Screen name="ProfileEdit" component={ProfileEditScreen} options={{ title: 'Sửa hồ sơ' }} />
          <Stack.Screen name="Password" component={PasswordScreen} options={{ title: 'Đổi mật khẩu' }} />
          <Stack.Screen name="DeliveryPhoto" component={DeliveryPhotoScreen} options={{ title: 'Xem ảnh' }} />
        </Stack.Group>
      </Stack.Navigator>
    </NavigationContainer>
  );
}
