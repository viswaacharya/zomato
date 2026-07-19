import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Palette } from '../../src/theme/colors';
import { sendPasswordResetEmail } from '../../src/firebase/auth';

const schema = z.object({
  email: z.string().email('Please enter a valid email'),
});
type ForgotForm = z.infer<typeof schema>;

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const { control, handleSubmit, formState: { errors } } = useForm<ForgotForm>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: ForgotForm) => {
    setIsLoading(true);
    try {
      await sendPasswordResetEmail(data.email);
      setSent(true);
    } catch {
      Alert.alert('Error', 'Failed to send reset email. Please check your email address.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <LinearGradient colors={[Palette.primary, Palette.primaryLight]} style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.emoji}>{sent ? '✅' : '🔑'}</Text>
        <Text style={styles.title}>{sent ? 'Email Sent!' : 'Forgot Password?'}</Text>
        <Text style={styles.subtitle}>
          {sent
            ? 'Check your inbox for the password reset link'
            : "No worries! Enter your email and we'll send a reset link"}
        </Text>
      </LinearGradient>

      <View style={styles.body}>
        {!sent ? (
          <>
            <Text style={styles.label}>Email Address</Text>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <View style={[styles.inputContainer, errors.email && styles.inputError]}>
                  <Ionicons name="mail-outline" size={20} color={Palette.gray400} style={styles.icon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your email"
                    placeholderTextColor={Palette.gray400}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    value={value}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              )}
            />
            {errors.email && <Text style={styles.errorText}>{errors.email.message}</Text>}

            <TouchableOpacity onPress={handleSubmit(onSubmit)} disabled={isLoading} activeOpacity={0.85} style={{ marginTop: 24 }}>
              <LinearGradient
                colors={[Palette.primary, Palette.primaryLight]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={styles.button}
              >
                {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Send Reset Link</Text>}
              </LinearGradient>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity onPress={() => router.replace('/(auth)/login')} activeOpacity={0.85}>
            <LinearGradient
              colors={[Palette.primary, Palette.primaryLight]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={styles.button}
            >
              <Text style={styles.buttonText}>Back to Login</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    paddingTop: 60, paddingBottom: 36, paddingHorizontal: 24,
    borderBottomLeftRadius: 32, borderBottomRightRadius: 32, gap: 8,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center', marginBottom: 8 },
  emoji: { fontSize: 40 },
  title: { fontSize: 26, fontWeight: '800', color: '#fff' },
  subtitle: { fontSize: 14, color: 'rgba(255,255,255,0.85)', lineHeight: 20 },
  body: { paddingHorizontal: 24, paddingTop: 32, gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: Palette.gray700, marginBottom: 4 },
  inputContainer: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1.5,
    borderColor: Palette.gray200, borderRadius: 12, backgroundColor: Palette.gray50,
    paddingHorizontal: 14, height: 52,
  },
  inputError: { borderColor: Palette.error, backgroundColor: Palette.errorLight },
  icon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: Palette.gray900 },
  errorText: { fontSize: 12, color: Palette.error, marginTop: 4, marginLeft: 4 },
  button: {
    height: 54, borderRadius: 14, justifyContent: 'center', alignItems: 'center',
    shadowColor: Palette.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
  },
  buttonText: { fontSize: 17, fontWeight: '700', color: '#fff' },
});
