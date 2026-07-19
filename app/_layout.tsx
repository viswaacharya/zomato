import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { useAuthStore } from '../src/store/authStore';
import { onAuthStateChanged } from '../src/firebase/auth';
import { UserService } from '../src/firebase/services/UserService';
import { NotificationService } from '../src/firebase/services/NotificationService';
import { useCartStore } from '../src/store/cartStore';
import { CartService } from '../src/firebase/services/CartService';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '../src/theme/ThemeProvider';
import * as SplashScreen from 'expo-splash-screen';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

function RootLayoutNav() {
  const { setUser, setInitialized } = useAuthStore();
  const { setCart } = useCartStore();
  const { isDark } = useTheme();

  useEffect(() => {
    let unsubscribeCart: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(async (firebaseUser) => {
      if (firebaseUser) {
        const user = await UserService.getUser(firebaseUser.uid);
        setUser(user);

        // Subscribe to cart
        unsubscribeCart = CartService.subscribeToCart(firebaseUser.uid, (cart) => {
          setCart(cart);
        });

        // Register FCM token
        const hasPermission = await NotificationService.requestPermission();
        if (hasPermission) {
          const token = await NotificationService.getFCMToken();
          if (token) {
            await UserService.addFCMToken(firebaseUser.uid, token);
          }
          NotificationService.onTokenRefresh(async (newToken) => {
            await UserService.addFCMToken(firebaseUser.uid, newToken);
          });
        }
      } else {
        setUser(null);
        setCart(null);
        if (unsubscribeCart) {
          unsubscribeCart();
          unsubscribeCart = undefined;
        }
      }
      setInitialized();
      SplashScreen.hideAsync();
    });

    return unsubscribeAuth;
  }, []);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(app)" options={{ headerShown: false }} />
        <Stack.Screen name="(admin)" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

import Constants from 'expo-constants';
import { StripeProvider } from '@stripe/stripe-react-native';

export default function RootLayout() {
  const publishableKey = Constants.expoConfig?.extra?.stripePublishableKey || '';

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <StripeProvider
            publishableKey={publishableKey}
            merchantIdentifier="merchant.com.yourcompany.zomatoclone"
          >
            <RootLayoutNav />
          </StripeProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
