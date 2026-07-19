import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useAuthStore } from '../../src/store/authStore';
import { signOut } from '../../src/firebase/auth';
import { OrderService } from '../../src/firebase/services/OrderService';
import { RestaurantService } from '../../src/firebase/services/RestaurantService';
import { UserService } from '../../src/firebase/services/UserService';
import { Palette } from '../../src/theme/colors';
import { Shadow } from '../../src/theme/tokens';

const StatCard = ({
  label, value, icon, color, bg,
}: { label: string; value: string; icon: string; color: string; bg: string }) => {
  const { theme } = useTheme();
  return (
    <View style={[styles.statCard, { backgroundColor: theme.card }]}>
      <View style={[styles.statIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon as any} size={22} color={color} />
      </View>
      <Text style={[styles.statValue, { color: theme.textPrimary }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{label}</Text>
    </View>
  );
};

const MenuCard = ({
  icon, title, subtitle, route, color,
}: { icon: string; title: string; subtitle: string; route: string; color: string }) => {
  const { theme } = useTheme();
  const router = useRouter();
  return (
    <TouchableOpacity
      style={[styles.menuCard, { backgroundColor: theme.card }]}
      onPress={() => router.push(route as any)}
      activeOpacity={0.85}
    >
      <View style={[styles.menuIcon, { backgroundColor: `${color}20` }]}>
        <Ionicons name={icon as any} size={22} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuTitle, { color: theme.textPrimary }]}>{title}</Text>
        <Text style={[styles.menuSubtitle, { color: theme.textSecondary }]}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.textTertiary} />
    </TouchableOpacity>
  );
};

export default function AdminDashboard() {
  const { theme } = useTheme();
  const router = useRouter();
  const { user, clearAuth } = useAuthStore();

  const { data: recentOrders } = useQuery({
    queryKey: ['admin', 'orders'],
    queryFn: () => OrderService.getAllOrders(undefined, undefined, 5),
    select: (r) => r.data,
  });

  const { data: restaurants } = useQuery({
    queryKey: ['admin', 'restaurants'],
    queryFn: () => RestaurantService.getRestaurants(undefined, 100),
    select: (r) => r.data,
  });

  const { data: users } = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => UserService.listUsers(undefined, 100),
    select: (r) => r.data,
  });

  const totalRevenue = recentOrders?.reduce((sum, o) => sum + o.grandTotal, 0) ?? 0;

  const handleSignOut = async () => {
    await signOut();
    clearAuth();
    router.replace('/(auth)/login');
  };

  const MENU_ITEMS = [
    { icon: 'restaurant', title: 'Restaurants', subtitle: `${restaurants?.length ?? 0} total`, route: '/(admin)/restaurants', color: Palette.primary },
    { icon: 'receipt', title: 'Orders', subtitle: 'Manage all orders', route: '/(admin)/orders', color: Palette.accentBlue },
    { icon: 'people', title: 'Users', subtitle: `${users?.length ?? 0} registered`, route: '/(admin)/users', color: Palette.accentPurple },
    { icon: 'images', title: 'Banners', subtitle: 'Home page banners', route: '/(admin)/banners', color: Palette.accentGreen },
    { icon: 'pricetag', title: 'Coupons', subtitle: 'Manage discount codes', route: '/(admin)/coupons', color: '#F59E0B' },
    { icon: 'analytics', title: 'Analytics', subtitle: 'Revenue & insights', route: '/(admin)/analytics', color: '#8B5CF6' },
    { icon: 'settings', title: 'Settings', subtitle: 'App configuration', route: '/(admin)/settings', color: Palette.gray600 },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <LinearGradient
          colors={['#1a1a2e', '#16213e', '#0f3460']}
          style={styles.header}
        >
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.welcomeLabel}>Admin Panel</Text>
              <Text style={styles.welcomeName}>Welcome, {user?.displayName?.split(' ')[0]} 👋</Text>
            </View>
            <TouchableOpacity style={styles.logoutBtn} onPress={handleSignOut}>
              <Ionicons name="log-out-outline" size={22} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Stat Cards */}
          <View style={styles.statsGrid}>
            <StatCard
              label="Total Orders"
              value={recentOrders?.length?.toString() ?? '0'}
              icon="receipt"
              color={Palette.primary}
              bg={Palette.primarySurface}
            />
            <StatCard
              label="Revenue"
              value={`₹${totalRevenue.toFixed(0)}`}
              icon="trending-up"
              color={Palette.success}
              bg={Palette.successLight}
            />
            <StatCard
              label="Restaurants"
              value={restaurants?.length?.toString() ?? '0'}
              icon="restaurant"
              color={Palette.accentBlue}
              bg={Palette.infoLight}
            />
            <StatCard
              label="Users"
              value={users?.length?.toString() ?? '0'}
              icon="people"
              color={Palette.accentPurple}
              bg="#F3E8FF"
            />
          </View>
        </LinearGradient>

        {/* Menu */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>MANAGE</Text>
          <View style={{ gap: 10 }}>
            {MENU_ITEMS.map((item, i) => (
              <MenuCard key={i} {...item} />
            ))}
          </View>
        </View>

        {/* Recent Orders */}
        {recentOrders && recentOrders.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>RECENT ORDERS</Text>
            <View style={[styles.recentCard, { backgroundColor: theme.card }]}>
              {recentOrders.map((order, i) => (
                <TouchableOpacity
                  key={order.id}
                  style={[styles.orderRow, i < recentOrders.length - 1 && { borderBottomColor: theme.divider, borderBottomWidth: 1 }]}
                  onPress={() => router.push(`/(app)/(orders)/${order.id}`)}
                >
                  <View>
                    <Text style={[styles.orderRestaurant, { color: theme.textPrimary }]}>{order.restaurantName}</Text>
                    <Text style={[styles.orderStatus, { color: theme.textSecondary }]}>
                      {order.status.replace('_', ' ').toUpperCase()}
                    </Text>
                  </View>
                  <Text style={[styles.orderTotal, { color: Palette.primary }]}>₹{order.grandTotal.toFixed(0)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 32,
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 },
  welcomeLabel: { fontSize: 12, color: 'rgba(255,255,255,0.6)', fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase' },
  welcomeName: { fontSize: 22, fontWeight: '800', color: '#fff', marginTop: 4 },
  logoutBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center',
  },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: {
    width: '47%', borderRadius: 16, padding: 14, gap: 8, alignItems: 'flex-start',
    ...Shadow.md,
  },
  statIcon: { width: 40, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 12, fontWeight: '500' },
  section: { paddingHorizontal: 16, paddingTop: 20 },
  sectionTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 10 },
  menuCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    padding: 14, borderRadius: 14, ...Shadow.sm,
  },
  menuIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  menuTitle: { fontSize: 15, fontWeight: '700' },
  menuSubtitle: { fontSize: 12, marginTop: 2 },
  recentCard: { borderRadius: 16, overflow: 'hidden', ...Shadow.sm },
  orderRow: { padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderRestaurant: { fontSize: 14, fontWeight: '600' },
  orderStatus: { fontSize: 12, marginTop: 2 },
  orderTotal: { fontSize: 15, fontWeight: '700' },
});
