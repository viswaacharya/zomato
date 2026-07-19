import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, Alert, Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { useAuthStore } from '../../../src/store/authStore';
import { useAppStore } from '../../../src/store/appStore';
import { signOut } from '../../../src/firebase/auth';
import { Palette } from '../../../src/theme/colors';
import { Shadow } from '../../../src/theme/tokens';

interface MenuSection {
  title: string;
  items: MenuItemDef[];
}

interface MenuItemDef {
  icon: string;
  label: string;
  route?: string;
  action?: () => void;
  badge?: string;
  rightElement?: React.ReactNode;
  destructive?: boolean;
}

const MenuItem = ({ item, onPress }: { item: MenuItemDef; onPress: () => void }) => {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      style={[styles.menuItem, { borderBottomColor: theme.divider }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.menuIcon, { backgroundColor: item.destructive ? Palette.errorLight : theme.backgroundTertiary }]}>
        <Ionicons
          name={item.icon as any}
          size={20}
          color={item.destructive ? Palette.error : Palette.primary}
        />
      </View>
      <Text style={[styles.menuLabel, { color: item.destructive ? Palette.error : theme.textPrimary }]}>
        {item.label}
      </Text>
      {item.badge && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{item.badge}</Text>
        </View>
      )}
      <View style={styles.menuRight}>
        {item.rightElement}
        {!item.rightElement && (
          <Ionicons name="chevron-forward" size={18} color={theme.textTertiary} />
        )}
      </View>
    </TouchableOpacity>
  );
};

export default function ProfileScreen() {
  const { theme, isDark, setThemeMode } = useTheme();
  const router = useRouter();
  const { user, clearAuth } = useAuthStore();
  const { themeMode } = useAppStore();

  const handleSignOut = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          clearAuth();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const menuSections: MenuSection[] = [
    {
      title: 'Account',
      items: [
        { icon: 'person-outline', label: 'Edit Profile', route: '/(app)/(profile)/edit-profile' },
        { icon: 'location-outline', label: 'My Addresses', route: '/(app)/(profile)/addresses' },
        { icon: 'card-outline', label: 'Saved Cards', route: '/(app)/(profile)/payments' },
        { icon: 'wallet-outline', label: 'Wallet & Transactions', route: '/(app)/(profile)/wallet' },
        { icon: 'pricetag-outline', label: 'Coupons', route: '/(app)/(profile)/coupons' },
      ],
    },
    {
      title: 'Preferences',
      items: [
        {
          icon: 'moon-outline',
          label: 'Dark Mode',
          rightElement: (
            <Switch
              value={isDark}
              onValueChange={(val) => setThemeMode(val ? 'dark' : 'light')}
              trackColor={{ false: Palette.gray300, true: Palette.primary }}
              thumbColor="#fff"
            />
          ),
        },
        { icon: 'notifications-outline', label: 'Notifications', route: '/(app)/(profile)/notifications' },
        { icon: 'globe-outline', label: 'Language', badge: 'English' },
      ],
    },
    {
      title: 'Support',
      items: [
        { icon: 'help-circle-outline', label: 'Help Center', route: '/(app)/(profile)/support' },
        { icon: 'chatbubble-outline', label: 'Chat with Us', route: '/(app)/(profile)/support' },
        { icon: 'star-outline', label: 'Rate the App' },
        { icon: 'share-outline', label: 'Share App' },
      ],
    },
    {
      title: 'Legal',
      items: [
        { icon: 'document-text-outline', label: 'Terms of Service' },
        { icon: 'shield-outline', label: 'Privacy Policy' },
      ],
    },
    {
      title: '',
      items: [
        { icon: 'log-out-outline', label: 'Sign Out', action: handleSignOut, destructive: true },
      ],
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <LinearGradient
          colors={[Palette.primary, Palette.primaryLight]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={styles.profileHeader}
        >
          <View style={styles.avatarContainer}>
            {user?.photoURL ? (
              <Image source={{ uri: user.photoURL }} style={styles.avatar} contentFit="cover" />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarInitial}>{user?.displayName?.[0]?.toUpperCase() ?? '?'}</Text>
              </View>
            )}
            <TouchableOpacity style={styles.cameraBtn} onPress={() => router.push('/(app)/(profile)/edit-profile')}>
              <Ionicons name="camera" size={14} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text style={styles.profileName}>{user?.displayName ?? 'User'}</Text>
          <Text style={styles.profileEmail}>{user?.email ?? user?.phone ?? ''}</Text>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>Orders</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>₹{user?.walletBalance?.toFixed(0) ?? '0'}</Text>
              <Text style={styles.statLabel}>Wallet</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{user?.loyaltyPoints ?? 0}</Text>
              <Text style={styles.statLabel}>Points</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Menu Sections */}
        {menuSections.map((section, sIdx) => (
          <View key={sIdx} style={styles.section}>
            {section.title ? (
              <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{section.title}</Text>
            ) : null}
            <View style={[styles.menuCard, { backgroundColor: theme.card }]}>
              {section.items.map((item, iIdx) => (
                <MenuItem
                  key={iIdx}
                  item={item}
                  onPress={item.action ?? (() => item.route && router.push(item.route as any))}
                />
              ))}
            </View>
          </View>
        ))}

        <Text style={[styles.version, { color: theme.textTertiary }]}>Version 1.0.0</Text>
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileHeader: {
    paddingTop: Platform.OS === 'ios' ? 60 : 32,
    paddingBottom: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 6,
  },
  avatarContainer: { position: 'relative', marginBottom: 8 },
  avatar: { width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: 'rgba(255,255,255,0.4)' },
  avatarPlaceholder: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: 'rgba(255,255,255,0.4)',
  },
  avatarInitial: { fontSize: 36, fontWeight: '700', color: '#fff' },
  cameraBtn: {
    position: 'absolute', bottom: 0, right: 0,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: Palette.primary, justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#fff',
  },
  profileName: { fontSize: 22, fontWeight: '800', color: '#fff' },
  profileEmail: { fontSize: 13, color: 'rgba(255,255,255,0.85)' },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 16,
    marginTop: 16,
    width: '100%',
    paddingVertical: 12,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: '800', color: '#fff' },
  statLabel: { fontSize: 11, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  statDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)' },
  section: { paddingHorizontal: 16, paddingTop: 20 },
  sectionTitle: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8 },
  menuCard: { borderRadius: 16, overflow: 'hidden', ...Shadow.sm },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 14,
    borderBottomWidth: 0.5,
  },
  menuIcon: {
    width: 36, height: 36, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
  },
  menuLabel: { flex: 1, fontSize: 15, fontWeight: '500' },
  badge: {
    backgroundColor: Palette.gray100,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
  },
  badgeText: { fontSize: 12, color: Palette.gray600, fontWeight: '600' },
  menuRight: { justifyContent: 'flex-end' },
  version: { textAlign: 'center', fontSize: 12, marginTop: 24 },
});
