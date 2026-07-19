import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, Link } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Palette } from '../../src/theme/colors';
import { signUpWithEmail } from '../../src/firebase/auth';

const signupSchema = z
  .object({
    displayName: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Please enter a valid email'),
    phone: z.string().min(10, 'Please enter a valid phone number'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type SignupForm = z.infer<typeof signupSchema>;

export default function SignupScreen() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (data: SignupForm) => {
    setIsLoading(true);
    try {
      await signUpWithEmail(data.email, data.password, data.displayName);
      Alert.alert(
        'Account Created! 🎉',
        'A verification email has been sent. Please verify your email to continue.',
        [{ text: 'OK', onPress: () => router.replace('/(auth)/login') }],
      );
    } catch (error: unknown) {
      const err = error as { code?: string };
      let message = 'Signup failed. Please try again.';
      if (err.code === 'auth/email-already-in-use') message = 'An account with this email already exists.';
      if (err.code === 'auth/weak-password') message = 'Please use a stronger password.';
      Alert.alert('Signup Failed', message);
    } finally {
      setIsLoading(false);
    }
  };

  const fields: Array<{
    name: keyof SignupForm;
    label: string;
    placeholder: string;
    icon: string;
    keyboardType?: 'default' | 'email-address' | 'phone-pad';
    secure?: boolean;
    showToggle?: boolean;
    onToggle?: () => void;
    isShowing?: boolean;
  }> = [
    { name: 'displayName', label: 'Full Name', placeholder: 'John Doe', icon: 'person-outline' },
    { name: 'email', label: 'Email', placeholder: 'john@example.com', icon: 'mail-outline', keyboardType: 'email-address' },
    { name: 'phone', label: 'Phone Number', placeholder: '+91 9876543210', icon: 'call-outline', keyboardType: 'phone-pad' },
    { name: 'password', label: 'Password', placeholder: 'Min. 8 characters', icon: 'lock-closed-outline', secure: !showPassword, showToggle: true, onToggle: () => setShowPassword(!showPassword), isShowing: showPassword },
    { name: 'confirmPassword', label: 'Confirm Password', placeholder: 'Re-enter password', icon: 'lock-closed-outline', secure: !showConfirm, showToggle: true, onToggle: () => setShowConfirm(!showConfirm), isShowing: showConfirm },
  ];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <LinearGradient
          colors={[Palette.primary, Palette.primaryLight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create Account</Text>
          <Text style={styles.headerSubtitle}>Join us for amazing food experiences</Text>
        </LinearGradient>

        {/* Form */}
        <View style={styles.formContainer}>
          {fields.map((field) => (
            <View key={field.name} style={styles.inputWrapper}>
              <Text style={styles.label}>{field.label}</Text>
              <Controller
                control={control}
                name={field.name}
                render={({ field: { onChange, onBlur, value } }) => (
                  <View
                    style={[
                      styles.inputContainer,
                      errors[field.name] && styles.inputError,
                    ]}
                  >
                    <Ionicons
                      name={field.icon as any}
                      size={20}
                      color={Palette.gray400}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder={field.placeholder}
                      placeholderTextColor={Palette.gray400}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      value={value}
                      keyboardType={field.keyboardType ?? 'default'}
                      secureTextEntry={field.secure}
                      autoCapitalize={field.name === 'displayName' ? 'words' : 'none'}
                      autoCorrect={false}
                    />
                    {field.showToggle && (
                      <TouchableOpacity onPress={field.onToggle} style={styles.eyeIcon}>
                        <Ionicons
                          name={field.isShowing ? 'eye-outline' : 'eye-off-outline'}
                          size={20}
                          color={Palette.gray400}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              />
              {errors[field.name] && (
                <Text style={styles.errorText}>{errors[field.name]?.message}</Text>
              )}
            </View>
          ))}

          {/* Terms */}
          <Text style={styles.termsText}>
            By creating an account, you agree to our{' '}
            <Text style={styles.termsLink}>Terms of Service</Text> and{' '}
            <Text style={styles.termsLink}>Privacy Policy</Text>
          </Text>

          {/* Signup Button */}
          <TouchableOpacity onPress={handleSubmit(onSubmit)} disabled={isLoading} activeOpacity={0.85}>
            <LinearGradient
              colors={[Palette.primary, Palette.primaryLight]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.signupButton}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.signupButtonText}>Create Account</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          {/* Login Link */}
          <View style={styles.loginRow}>
            <Text style={styles.loginText}>Already have an account? </Text>
            <Link href="/(auth)/login" asChild>
              <TouchableOpacity>
                <Text style={styles.loginLink}>Sign In</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    paddingTop: 60,
    paddingBottom: 32,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.85)',
  },
  formContainer: {
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 40,
  },
  inputWrapper: { marginBottom: 16 },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.gray700,
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Palette.gray200,
    borderRadius: 12,
    backgroundColor: Palette.gray50,
    paddingHorizontal: 14,
    height: 52,
  },
  inputError: {
    borderColor: Palette.error,
    backgroundColor: Palette.errorLight,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: Palette.gray900 },
  eyeIcon: { padding: 4 },
  errorText: { fontSize: 12, color: Palette.error, marginTop: 4, marginLeft: 4 },
  termsText: {
    fontSize: 13,
    color: Palette.gray500,
    textAlign: 'center',
    lineHeight: 20,
    marginVertical: 16,
  },
  termsLink: { color: Palette.primary, fontWeight: '600' },
  signupButton: {
    height: 54,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Palette.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  signupButtonText: { fontSize: 17, fontWeight: '700', color: '#fff' },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  loginText: { fontSize: 15, color: Palette.gray600 },
  loginLink: { fontSize: 15, color: Palette.primary, fontWeight: '700' },
});
