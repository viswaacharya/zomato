import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Palette } from '../../src/theme/colors';
import { sendPhoneOTP, verifyPhoneOTP } from '../../src/firebase/auth';

const OTP_LENGTH = 6;

export default function OTPScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ phone?: string }>();
  const [phone, setPhone] = useState(params.phone ?? '');
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [confirmation, setConfirmation] = useState<FirebaseAuthTypes.ConfirmationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [sendingOTP, setSendingOTP] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [otpSent, setOtpSent] = useState(false);
  const inputRefs = useRef<Array<TextInput | null>>(Array(OTP_LENGTH).fill(null));
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startCountdown = () => {
    setCountdown(30);
    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleSendOTP = async () => {
    if (!phone || phone.length < 10) {
      Alert.alert('Invalid Phone', 'Please enter a valid phone number');
      return;
    }
    setSendingOTP(true);
    try {
      const formattedPhone = phone.startsWith('+') ? phone : `+91${phone}`;
      const result = await sendPhoneOTP(formattedPhone);
      setConfirmation(result);
      setOtpSent(true);
      startCountdown();
    } catch (error) {
      Alert.alert('Error', 'Failed to send OTP. Please check your phone number.');
    } finally {
      setSendingOTP(false);
    }
  };

  const handleOTPChange = (text: string, index: number) => {
    const newOtp = [...otp];

    if (text.length > 1) {
      // Handle paste
      const pasted = text.slice(0, OTP_LENGTH).split('');
      const merged = [...pasted, ...Array(OTP_LENGTH).fill('')].slice(0, OTP_LENGTH);
      setOtp(merged);
      inputRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
      return;
    }

    newOtp[index] = text;
    setOtp(newOtp);

    if (text && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length !== OTP_LENGTH) {
      Alert.alert('Invalid OTP', 'Please enter the complete 6-digit OTP');
      return;
    }
    if (!confirmation) {
      Alert.alert('Error', 'Please request OTP first');
      return;
    }
    setLoading(true);
    try {
      await verifyPhoneOTP(confirmation, code);
      router.replace('/(app)/(home)');
    } catch (error) {
      Alert.alert('Verification Failed', 'The OTP you entered is incorrect. Please try again.');
      setOtp(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      {/* Header */}
      <LinearGradient
        colors={[Palette.primary, Palette.primaryLight]}
        style={styles.header}
      >
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.emoji}>📱</Text>
        <Text style={styles.title}>{otpSent ? 'Enter OTP' : 'Phone Login'}</Text>
        <Text style={styles.subtitle}>
          {otpSent
            ? `We sent a 6-digit code to ${phone}`
            : 'Enter your phone number to receive OTP'}
        </Text>
      </LinearGradient>

      <View style={styles.body}>
        {!otpSent ? (
          /* Phone Input */
          <>
            <Text style={styles.label}>Phone Number</Text>
            <View style={styles.phoneContainer}>
              <View style={styles.countryCode}>
                <Text style={styles.countryCodeText}>🇮🇳 +91</Text>
              </View>
              <TextInput
                style={styles.phoneInput}
                placeholder="Enter 10-digit number"
                placeholderTextColor={Palette.gray400}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                maxLength={10}
              />
            </View>

            <TouchableOpacity onPress={handleSendOTP} disabled={sendingOTP} activeOpacity={0.85}>
              <LinearGradient
                colors={[Palette.primary, Palette.primaryLight]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.button}
              >
                {sendingOTP ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>Send OTP</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </>
        ) : (
          /* OTP Input */
          <>
            <View style={styles.otpRow}>
              {otp.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={(ref) => { inputRefs.current[index] = ref; }}
                  style={[
                    styles.otpBox,
                    digit ? styles.otpBoxFilled : null,
                    index === otp.findIndex((d) => !d) && styles.otpBoxActive,
                  ]}
                  value={digit}
                  onChangeText={(text) => handleOTPChange(text, index)}
                  onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
                  keyboardType="number-pad"
                  maxLength={1}
                  textAlign="center"
                  selectTextOnFocus
                />
              ))}
            </View>

            {/* Resend */}
            <View style={styles.resendRow}>
              <Text style={styles.resendText}>Didn't receive OTP? </Text>
              {countdown > 0 ? (
                <Text style={styles.countdownText}>{countdown}s</Text>
              ) : (
                <TouchableOpacity onPress={handleSendOTP} disabled={sendingOTP}>
                  <Text style={styles.resendLink}>Resend</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Verify Button */}
            <TouchableOpacity onPress={handleVerify} disabled={loading} activeOpacity={0.85}>
              <LinearGradient
                colors={[Palette.primary, Palette.primaryLight]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.button}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>Verify & Continue</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Change Number */}
            <TouchableOpacity onPress={() => setOtpSent(false)} style={styles.changeNumber}>
              <Text style={styles.changeNumberText}>Change Phone Number</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    paddingTop: 60,
    paddingBottom: 36,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    gap: 8,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center', marginBottom: 8 },
  emoji: { fontSize: 40 },
  title: { fontSize: 26, fontWeight: '800', color: '#fff' },
  subtitle: { fontSize: 14, color: 'rgba(255,255,255,0.85)', lineHeight: 20 },
  body: { paddingHorizontal: 24, paddingTop: 32, gap: 16 },
  label: { fontSize: 14, fontWeight: '600', color: Palette.gray700, marginBottom: 4 },
  phoneContainer: {
    flexDirection: 'row',
    borderWidth: 1.5,
    borderColor: Palette.gray200,
    borderRadius: 12,
    overflow: 'hidden',
    height: 52,
  },
  countryCode: {
    paddingHorizontal: 14,
    justifyContent: 'center',
    backgroundColor: Palette.gray100,
    borderRightWidth: 1,
    borderRightColor: Palette.gray200,
  },
  countryCodeText: { fontSize: 15, fontWeight: '600', color: Palette.gray700 },
  phoneInput: { flex: 1, paddingHorizontal: 14, fontSize: 15, color: Palette.gray900 },
  button: {
    height: 54,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    shadowColor: Palette.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  buttonText: { fontSize: 17, fontWeight: '700', color: '#fff' },
  otpRow: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginVertical: 8 },
  otpBox: {
    width: 48,
    height: 56,
    borderWidth: 2,
    borderColor: Palette.gray200,
    borderRadius: 12,
    fontSize: 22,
    fontWeight: '700',
    color: Palette.gray900,
    backgroundColor: Palette.gray50,
  },
  otpBoxFilled: {
    borderColor: Palette.primary,
    backgroundColor: Palette.primarySurface,
  },
  otpBoxActive: {
    borderColor: Palette.primary,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  resendText: { fontSize: 14, color: Palette.gray500 },
  countdownText: { fontSize: 14, color: Palette.gray500, fontWeight: '600' },
  resendLink: { fontSize: 14, color: Palette.primary, fontWeight: '700' },
  changeNumber: { alignItems: 'center', marginTop: 8 },
  changeNumberText: { fontSize: 14, color: Palette.gray500, textDecorationLine: 'underline' },
});
