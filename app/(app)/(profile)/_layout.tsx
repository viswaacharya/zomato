import { Stack } from 'expo-router';
import { useTheme } from '../../../src/theme/ThemeProvider';
export default function ProfileLayout() {
  const { theme } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="edit-profile" />
      <Stack.Screen name="addresses" />
      <Stack.Screen name="payments" />
      <Stack.Screen name="wallet" />
      <Stack.Screen name="coupons" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="support" />
    </Stack>
  );
}
