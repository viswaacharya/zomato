import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Dimensions, Image } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSequence,
  withDelay,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Palette } from '../../src/theme/colors';
import { useAppStore } from '../../src/store/appStore';
import { useAuthStore } from '../../src/store/authStore';

const { width, height } = Dimensions.get('window');

export default function SplashScreen() {
  const router = useRouter();
  const { hasSeenOnboarding } = useAppStore();
  const { isAuthenticated } = useAuthStore();

  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.6);
  const textOpacity = useSharedValue(0);
  const taglineOpacity = useSharedValue(0);

  const navigateNext = () => {
    if (isAuthenticated) {
      router.replace('/(app)/(home)');
    } else if (hasSeenOnboarding) {
      router.replace('/(auth)/login');
    } else {
      router.replace('/(auth)/onboarding');
    }
  };

  useEffect(() => {
    logoOpacity.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) });
    logoScale.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.back(1.2)) });

    textOpacity.value = withDelay(400, withTiming(1, { duration: 500 }));
    taglineOpacity.value = withDelay(
      800,
      withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) }, () => {
        runOnJS(setTimeout)(() => runOnJS(navigateNext)(), 1000);
      }),
    );
  }, []);

  const logoAnimStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const textAnimStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
  }));

  const taglineAnimStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
  }));

  return (
    <LinearGradient
      colors={['#FF5A00', '#FF8C00', '#FFB347']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={styles.content}>
        {/* Logo Icon */}
        <Animated.View style={[styles.logoContainer, logoAnimStyle]}>
          <View style={styles.logoCircle}>
            <View style={styles.logoInner}>
              <View style={styles.forkKnife}>
                <View style={styles.fork} />
                <View style={styles.knife} />
              </View>
            </View>
          </View>
        </Animated.View>

        {/* App Name */}
        <Animated.Text style={[styles.appName, textAnimStyle]}>
          ZomatoClone
        </Animated.Text>

        {/* Tagline */}
        <Animated.Text style={[styles.tagline, taglineAnimStyle]}>
          Delivering Happiness 🍽️
        </Animated.Text>
      </View>

      {/* Bottom version */}
      <Animated.Text style={[styles.version, taglineAnimStyle]}>
        v1.0.0
      </Animated.Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    gap: 16,
  },
  logoContainer: {
    marginBottom: 8,
  },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  logoInner: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  forkKnife: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  fork: {
    width: 4,
    height: 28,
    backgroundColor: '#fff',
    borderRadius: 2,
  },
  knife: {
    width: 4,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderRadius: 2,
    transform: [{ skewX: '5deg' }],
  },
  appName: {
    fontSize: 36,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '500',
  },
  version: {
    position: 'absolute',
    bottom: 48,
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
  },
});
