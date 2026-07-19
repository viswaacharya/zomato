import { Stack } from 'expo-router';
import { useTheme } from '../../../src/theme/ThemeProvider';

export default function OrdersLayout() {
  const { theme } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="[id]" />
      <Stack.Screen name="checkout" options={{ presentation: 'card', animation: 'slide_from_bottom' }} />
    </Stack>
  );
}
