import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '../../src/store/authStore';
import { useAppStore } from '../../src/store/appStore';
import { ActivityIndicator, View } from 'react-native';
import { Palette } from '../../src/theme/colors';

export default function AuthLayout() {
  const { isAuthenticated, isInitialized, user } = useAuthStore();
  const { hasSeenOnboarding } = useAppStore();

  if (!isInitialized) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator color={Palette.primary} size="large" />
      </View>
    );
  }

  if (isAuthenticated && user) {
    if (user.role === 'admin') return <Redirect href="/(admin)/dashboard" />;
    return <Redirect href="/(app)/(home)" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="splash" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="login" />
      <Stack.Screen name="signup" />
      <Stack.Screen name="otp" />
      <Stack.Screen name="forgot-password" />
    </Stack>
  );
}
