import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AccountScreen from '../screens/AccountScreen';
import BookingsScreen from '../screens/BookingsScreen';
import HomeScreen from '../screens/HomeScreen';
import LoginScreen from '../screens/LoginScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import RegisterScreen from '../screens/RegisterScreen';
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
        options={{ title: 'Thông báo', tabBarIcon: tabIcon('notifications') }} />
      <Tab.Screen name="Account" component={AccountScreen}
        options={{ title: 'Tài khoản', tabBarIcon: tabIcon('person') }} />
    </Tab.Navigator>
  );
}

// Màn hình mở đè lên bốn tab khai báo trong Stack.
export default function RootNavigator() {
  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator>
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Đăng nhập' }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Đăng ký' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
