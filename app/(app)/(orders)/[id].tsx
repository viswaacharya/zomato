import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, ActivityIndicator, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MapView, { Marker } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { useAuthStore } from '../../../src/store/authStore';
import { OrderService } from '../../../src/firebase/services/OrderService';
import { Palette } from '../../../src/theme/colors';
import { Shadow } from '../../../src/theme/tokens';
import { Order, OrderStatus } from '../../../src/types';

const STATUS_STEPS: { status: OrderStatus; label: string; emoji: string; description: string }[] = [
  { status: 'confirmed', label: 'Order Confirmed', emoji: '✅', description: 'Restaurant accepted your order' },
  { status: 'preparing', label: 'Preparing', emoji: '👨‍🍳', description: 'Chef is cooking your food' },
  { status: 'ready', label: 'Ready', emoji: '📦', description: 'Your order is ready for pickup' },
  { status: 'picked_up', label: 'Picked Up', emoji: '🏍️', description: 'Delivery partner picked up your order' },
  { status: 'out_for_delivery', label: 'Out for Delivery', emoji: '🚀', description: 'On the way to your location' },
  { status: 'delivered', label: 'Delivered', emoji: '🎉', description: 'Order delivered successfully!' },
];

const STATUS_ORDER: OrderStatus[] = [
  'pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'out_for_delivery', 'delivered',
];

const getStatusIndex = (status: OrderStatus) => STATUS_ORDER.indexOf(status);

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { theme } = useTheme();
  const { user } = useAuthStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    const unsubscribe = OrderService.subscribeToOrder(id, (updatedOrder) => {
      setOrder(updatedOrder);
      setLoading(false);
    });
    return unsubscribe;
  }, [id]);

  const handleCancelOrder = async () => {
    if (!order) return;
    Alert.alert(
      'Cancel Order?',
      'Are you sure you want to cancel this order?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            await OrderService.cancelOrder(order.id, 'Customer cancelled');
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
        <ActivityIndicator color={Palette.primary} size="large" />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.textPrimary }}>Order not found</Text>
      </View>
    );
  }

  const currentStatusIndex = getStatusIndex(order.status);
  const isCancelled = order.status === 'cancelled';
  const isDelivered = order.status === 'delivered';
  const canCancel = ['pending', 'confirmed'].includes(order.status);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <LinearGradient
        colors={isCancelled ? ['#EF4444', '#F87171'] : isDelivered ? [Palette.success, '#34D399'] : [Palette.primary, Palette.primaryLight]}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order #{order.id.slice(-6).toUpperCase()}</Text>
        <Text style={styles.headerSubtitle}>{order.restaurantName}</Text>

        {/* Status Badge */}
        <View style={styles.statusBadge}>
          <Text style={styles.statusEmoji}>
            {isCancelled ? '❌' : STATUS_STEPS.find((s) => s.status === order.status)?.emoji ?? '🕒'}
          </Text>
          <Text style={styles.statusLabel}>
            {isCancelled ? 'Order Cancelled' : STATUS_STEPS.find((s) => s.status === order.status)?.label ?? 'Processing'}
          </Text>
        </View>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Order Timeline */}
        {!isCancelled && (
          <View style={[styles.timelineCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>Order Progress</Text>
            {STATUS_STEPS.map((step, index) => {
              const stepStatusIndex = getStatusIndex(step.status);
              const isCompleted = stepStatusIndex <= currentStatusIndex;
              const isCurrent = step.status === order.status;

              return (
                <View key={step.status} style={styles.timelineItem}>
                  {/* Connector Line */}
                  {index < STATUS_STEPS.length - 1 && (
                    <View style={[
                      styles.timelineConnector,
                      { backgroundColor: isCompleted ? Palette.primary : theme.border },
                    ]} />
                  )}

                  {/* Dot */}
                  <View style={[
                    styles.timelineDot,
                    {
                      backgroundColor: isCompleted ? Palette.primary : theme.border,
                      borderColor: isCurrent ? Palette.primary : 'transparent',
                      borderWidth: isCurrent ? 3 : 0,
                    },
                  ]}>
                    {isCompleted && <Ionicons name="checkmark" size={12} color="#fff" />}
                  </View>

                  {/* Content */}
                  <View style={styles.timelineContent}>
                    <Text style={styles.stepEmoji}>{step.emoji}</Text>
                    <View>
                      <Text style={[
                        styles.stepLabel,
                        {
                          color: isCompleted ? theme.textPrimary : theme.textTertiary,
                          fontWeight: isCurrent ? '700' : '500',
                        },
                      ]}>
                        {step.label}
                      </Text>
                      {isCurrent && (
                        <Text style={[styles.stepDesc, { color: theme.textSecondary }]}>{step.description}</Text>
                      )}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Map View */}
        {order.address.latitude && order.address.longitude && !isCancelled && (
          <View style={[styles.mapContainer, { backgroundColor: theme.card }]}>
            <MapView
              style={styles.map}
              initialRegion={{
                latitude: order.address.latitude,
                longitude: order.address.longitude,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
              }}
              pitchEnabled={false}
              rotateEnabled={false}
              scrollEnabled={false}
              zoomEnabled={false}
            >
              <Marker
                coordinate={{ latitude: order.address.latitude, longitude: order.address.longitude }}
                title="Delivery Location"
              />
            </MapView>
            <View style={styles.mapOverlay}>
              <Text style={styles.mapOverlayText}>Live tracking available when order is out for delivery</Text>
            </View>
          </View>
        )}

        {/* Delivery Address */}
        <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
          <View style={styles.infoRow}>
            <Ionicons name="location" size={18} color={Palette.primary} />
            <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>Delivery Address</Text>
          </View>
          <Text style={[styles.addressText, { color: theme.textSecondary }]}>
            {order.address.addressLine1}, {order.address.city} - {order.address.pincode}
          </Text>
        </View>

        {/* Order Items */}
        <View style={[styles.itemsCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>Order Items</Text>
          {order.items.map((item, i) => (
            <View key={i} style={styles.orderItem}>
              <View style={[styles.vegDot, { backgroundColor: item.isVeg ? Palette.veg : Palette.nonVeg }]} />
              <Text style={[styles.itemName, { color: theme.textPrimary }]}>
                {item.quantity}x {item.foodName}
              </Text>
              <Text style={[styles.itemPrice, { color: theme.textPrimary }]}>₹{item.totalPrice}</Text>
            </View>
          ))}
          <View style={[styles.divider, { backgroundColor: theme.divider }]} />
          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, { color: theme.textPrimary }]}>Grand Total</Text>
            <Text style={[styles.totalValue, { color: Palette.primary }]}>₹{order.grandTotal.toFixed(0)}</Text>
          </View>
        </View>

        {/* Payment Info */}
        <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
          <View style={styles.infoRow}>
            <Ionicons name="card" size={18} color={Palette.primary} />
            <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>Payment</Text>
          </View>
          <View style={styles.paymentRow}>
            <Text style={[styles.paymentMethod, { color: theme.textSecondary }]}>
              {order.paymentMethod.toUpperCase()}
            </Text>
            <View style={[
              styles.paymentStatus,
              { backgroundColor: order.paymentStatus === 'paid' ? Palette.successLight : Palette.warningLight },
            ]}>
              <Text style={[styles.paymentStatusText, { color: order.paymentStatus === 'paid' ? Palette.success : '#B8860B' }]}>
                {order.paymentStatus.toUpperCase()}
              </Text>
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actionsSection}>
          {canCancel && (
            <TouchableOpacity style={[styles.cancelBtn, { borderColor: Palette.error }]} onPress={handleCancelOrder}>
              <Text style={[styles.cancelBtnText, { color: Palette.error }]}>Cancel Order</Text>
            </TouchableOpacity>
          )}
          {isDelivered && !order.rating.isRated && (
            <TouchableOpacity
              style={styles.rateBtn}
              onPress={() => router.push({ pathname: '/(app)/(orders)/[id]', params: { id: order.id, action: 'rate' } })}
            >
              <LinearGradient
                colors={[Palette.primary, Palette.primaryLight]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={styles.rateBtnGradient}
              >
                <Text style={styles.rateBtnText}>⭐ Rate your order</Text>
              </LinearGradient>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.supportBtn, { borderColor: theme.border }]}
            onPress={() => router.push('/(app)/(profile)/support')}
          >
            <Ionicons name="help-circle-outline" size={18} color={theme.textSecondary} />
            <Text style={[styles.supportBtnText, { color: theme.textSecondary }]}>Help & Support</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    paddingTop: Platform.OS === 'ios' ? 56 : 28,
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 4,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center', marginBottom: 8 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#fff' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.85)' },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 12,
  },
  statusEmoji: { fontSize: 18 },
  statusLabel: { fontSize: 14, fontWeight: '700', color: '#fff' },
  timelineCard: { margin: 16, borderRadius: 16, padding: 16, gap: 0, ...Shadow.sm },
  cardTitle: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 10,
    position: 'relative',
    paddingLeft: 44,
  },
  timelineConnector: {
    position: 'absolute',
    left: 27,
    top: 36,
    width: 2,
    height: '100%',
    zIndex: 0,
  },
  timelineDot: {
    position: 'absolute',
    left: 16,
    top: 10,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  timelineContent: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  stepEmoji: { fontSize: 20 },
  stepLabel: { fontSize: 14 },
  stepDesc: { fontSize: 12, marginTop: 2, lineHeight: 16 },
  mapContainer: { marginHorizontal: 16, marginBottom: 12, borderRadius: 16, overflow: 'hidden', height: 180, ...Shadow.sm, position: 'relative' },
  map: { width: '100%', height: '100%' },
  mapOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.5)', padding: 8, alignItems: 'center' },
  mapOverlayText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  infoCard: { marginHorizontal: 16, marginBottom: 12, borderRadius: 16, padding: 16, gap: 8, ...Shadow.sm },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  addressText: { fontSize: 13, lineHeight: 20 },
  itemsCard: { marginHorizontal: 16, marginBottom: 12, borderRadius: 16, padding: 16, gap: 10, ...Shadow.sm },
  orderItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  vegDot: { width: 10, height: 10, borderRadius: 5 },
  itemName: { flex: 1, fontSize: 14 },
  itemPrice: { fontSize: 14, fontWeight: '600' },
  divider: { height: 1 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontSize: 16, fontWeight: '700' },
  totalValue: { fontSize: 17, fontWeight: '800' },
  paymentRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  paymentMethod: { fontSize: 14, fontWeight: '600' },
  paymentStatus: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  paymentStatusText: { fontSize: 12, fontWeight: '700' },
  actionsSection: { paddingHorizontal: 16, gap: 10 },
  cancelBtn: {
    borderWidth: 2, borderRadius: 14, height: 48,
    justifyContent: 'center', alignItems: 'center',
  },
  cancelBtnText: { fontSize: 15, fontWeight: '700' },
  rateBtn: {},
  rateBtnGradient: {
    height: 52, borderRadius: 14, justifyContent: 'center', alignItems: 'center',
    ...Shadow.brand,
  },
  rateBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  supportBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1, borderRadius: 14, height: 48,
  },
  supportBtnText: { fontSize: 14, fontWeight: '500' },
});
