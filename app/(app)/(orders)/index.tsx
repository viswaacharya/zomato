import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Platform, ActivityIndicator, FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { useAuthStore } from '../../../src/store/authStore';
import { OrderService } from '../../../src/firebase/services/OrderService';
import { Palette } from '../../../src/theme/colors';
import { Shadow } from '../../../src/theme/tokens';
import { Order, OrderStatus } from '../../../src/types';
import { format } from 'date-fns';

const STATUS_COLORS: Record<OrderStatus, { bg: string; text: string }> = {
  pending: { bg: '#FFF8D6', text: '#B8860B' },
  confirmed: { bg: Palette.infoLight, text: Palette.info },
  preparing: { bg: '#FFF0E8', text: Palette.primary },
  ready: { bg: Palette.successLight, text: Palette.success },
  picked_up: { bg: Palette.infoLight, text: Palette.info },
  out_for_delivery: { bg: Palette.infoLight, text: Palette.info },
  delivered: { bg: Palette.successLight, text: Palette.success },
  cancelled: { bg: Palette.errorLight, text: Palette.error },
  refunded: { bg: Palette.infoLight, text: Palette.info },
};

const OrderCard = ({ order, onPress }: { order: Order; onPress: () => void }) => {
  const { theme } = useTheme();
  const colors = STATUS_COLORS[order.status] ?? { bg: '#eee', text: '#666' };
  const dateStr = order.createdAt?.toDate ? format(order.createdAt.toDate(), 'dd MMM yyyy, hh:mm a') : '';

  return (
    <TouchableOpacity
      style={[styles.orderCard, { backgroundColor: theme.card }]}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <View style={styles.orderCardHeader}>
        <View>
          <Text style={[styles.restaurantName, { color: theme.textPrimary }]}>{order.restaurantName}</Text>
          <Text style={[styles.orderDate, { color: theme.textSecondary }]}>{dateStr}</Text>
        </View>
        <View style={[styles.statusPill, { backgroundColor: colors.bg }]}>
          <Text style={[styles.statusText, { color: colors.text }]}>
            {order.status.replace('_', ' ').toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: theme.divider }]} />

      <View style={styles.orderItemsPreview}>
        <Text style={[styles.itemsText, { color: theme.textSecondary }]}>
          {order.items.slice(0, 2).map((i) => `${i.quantity}x ${i.foodName}`).join(', ')}
          {order.items.length > 2 ? ` +${order.items.length - 2} more` : ''}
        </Text>
      </View>

      <View style={styles.orderCardFooter}>
        <Text style={[styles.totalText, { color: theme.textPrimary }]}>₹{order.grandTotal.toFixed(0)}</Text>
        <View style={styles.footerRight}>
          {order.status === 'delivered' && (
            <TouchableOpacity style={styles.reorderBtn}>
              <Text style={styles.reorderText}>Reorder</Text>
            </TouchableOpacity>
          )}
          <Ionicons name="chevron-forward" size={18} color={theme.textTertiary} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default function OrdersScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { user } = useAuthStore();

  const { data, isLoading } = useQuery({
    queryKey: ['orders', user?.id],
    queryFn: () => OrderService.getUserOrders(user!.uid, undefined, 20),
    enabled: !!user,
    select: (r) => r.data,
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.surface }]}>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>My Orders</Text>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={Palette.primary} size="large" />
        </View>
      ) : !data?.length ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>📋</Text>
          <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>No orders yet</Text>
          <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            Your past orders will appear here
          </Text>
          <TouchableOpacity
            style={styles.browseBtn}
            onPress={() => router.push('/(app)/(restaurants)')}
          >
            <Text style={styles.browseBtnText}>Browse Restaurants</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <OrderCard
              order={item}
              onPress={() => router.push(`/(app)/(orders)/${item.id}`)}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: Platform.OS === 'ios' ? 56 : 28,
    paddingHorizontal: 16,
    paddingBottom: 12,
    ...Shadow.sm,
  },
  headerTitle: { fontSize: 24, fontWeight: '800' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, paddingHorizontal: 32 },
  emptyEmoji: { fontSize: 64 },
  emptyTitle: { fontSize: 22, fontWeight: '700' },
  emptySubtitle: { fontSize: 14, textAlign: 'center' },
  browseBtn: {
    backgroundColor: Palette.primary, paddingHorizontal: 24,
    paddingVertical: 12, borderRadius: 12, marginTop: 8,
  },
  browseBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  list: { padding: 16, gap: 12 },
  orderCard: { borderRadius: 16, padding: 16, gap: 12, ...Shadow.sm },
  orderCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  restaurantName: { fontSize: 16, fontWeight: '700' },
  orderDate: { fontSize: 12, marginTop: 2 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 11, fontWeight: '700' },
  divider: { height: 1 },
  orderItemsPreview: {},
  itemsText: { fontSize: 13, lineHeight: 18 },
  orderCardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalText: { fontSize: 16, fontWeight: '700' },
  footerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  reorderBtn: {
    paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: 8, backgroundColor: Palette.primarySurface,
  },
  reorderText: { fontSize: 13, fontWeight: '700', color: Palette.primary },
});
