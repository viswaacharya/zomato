import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { useAuthStore } from '../../../src/store/authStore';
import { useCartStore } from '../../../src/store/cartStore';
import { AddressService } from '../../../src/firebase/services/AddressService';
import { OrderService } from '../../../src/firebase/services/OrderService';
import { CouponService } from '../../../src/firebase/services/CouponService';
import { Palette } from '../../../src/theme/colors';
import { Shadow } from '../../../src/theme/tokens';
import { Address, PaymentMethod, OrderItem } from '../../../src/types';
import { useStripe } from '@stripe/stripe-react-native';
import functions from '@react-native-firebase/functions';

const PAYMENT_METHODS = [
  { id: 'cod', label: 'Cash on Delivery', emoji: '💵', subtitle: 'Pay when you receive' },
  { id: 'card', label: 'Credit/Debit Card', emoji: '💳', subtitle: 'Stripe secure payment' },
  { id: 'upi', label: 'UPI', emoji: '📱', subtitle: 'GPay, PhonePe, Paytm' },
  { id: 'wallet', label: 'Wallet', emoji: '👛', subtitle: 'Use your wallet balance' },
];

export default function CheckoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    grandTotal: string;
    couponCode: string;
    couponDiscount: string;
    deliveryFee: string;
    platformFee: string;
    tax: string;
  }>();
  const { theme } = useTheme();
  const { user } = useAuthStore();
  const cart = useCartStore((s) => s.cart);
  const clearCart = useCartStore((s) => s.clearCart);
  const cartSubtotal = useCartStore((s) => s.subtotal());

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const grandTotal = parseFloat(params.grandTotal ?? '0');
  const couponCode = params.couponCode ?? '';
  const couponDiscount = parseFloat(params.couponDiscount ?? '0');
  const deliveryFee = parseFloat(params.deliveryFee ?? '0');
  const platformFee = parseFloat(params.platformFee ?? '0');
  const tax = parseFloat(params.tax ?? '0');

  const { data: addresses = [], isLoading: addressLoading } = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: () => AddressService.getUserAddresses(user!.uid),
    enabled: !!user,
    onSuccess: (data) => {
      if (data.length > 0 && !selectedAddressId) {
        const defaultAddr = data.find((a) => a.isDefault) ?? data[0];
        setSelectedAddressId(defaultAddr.id);
      }
    },
  });

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId);

  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      Alert.alert('Select Address', 'Please select a delivery address');
      return;
    }
    if (!cart || !user) return;

    setIsPlacingOrder(true);
    try {
      const items: OrderItem[] = cart.items.map((item) => ({
        foodId: item.foodId,
        foodName: item.foodName,
        foodImageURL: item.foodImageURL,
        price: item.price,
        quantity: item.quantity,
        selectedCustomizations: item.selectedCustomizations,
        instructions: item.instructions,
        totalPrice: item.totalPrice,
        isVeg: item.isVeg,
      }));

      let clientSecretStr = '';

      if (paymentMethod === 'card') {
        try {
          const { data } = await functions().httpsCallable('createPaymentIntent')({
            amount: grandTotal,
            currency: 'inr',
            userId: user.id,
          });
          
          clientSecretStr = (data as any).clientSecret;
          if (!clientSecretStr) throw new Error('No client secret returned');

          const initResponse = await initPaymentSheet({
            merchantDisplayName: 'Zomato Clone',
            paymentIntentClientSecret: clientSecretStr,
            defaultBillingDetails: {
              name: user.displayName || 'Guest',
              email: user.email || undefined,
              phone: user.phone || undefined,
            },
          });

          if (initResponse.error) throw new Error(initResponse.error.message);

          const paymentResponse = await presentPaymentSheet();
          if (paymentResponse.error) throw new Error(paymentResponse.error.message);
        } catch (err: any) {
          setIsPlacingOrder(false);
          Alert.alert('Payment Failed', err.message);
          return;
        }
      }

      const orderId = await OrderService.placeOrder({
        userId: user.id,
        restaurantId: cart.restaurantId,
        restaurantName: cart.restaurantName,
        restaurantLogoURL: '',
        deliveryAgentId: '',
        items,
        status: 'pending',
        statusHistory: [],
        address: {
          type: selectedAddress.type,
          label: selectedAddress.label,
          addressLine1: selectedAddress.addressLine1,
          addressLine2: selectedAddress.addressLine2,
          landmark: selectedAddress.landmark,
          city: selectedAddress.city,
          state: selectedAddress.state,
          pincode: selectedAddress.pincode,
          country: selectedAddress.country,
          latitude: selectedAddress.latitude,
          longitude: selectedAddress.longitude,
        },
        paymentMethod,
        paymentStatus: paymentMethod === 'cod' ? 'pending' : 'paid',
        stripePaymentIntentId: clientSecretStr,
        subtotal: cartSubtotal,
        deliveryFee,
        platformFee,
        tax,
        discount: 0,
        couponCode,
        couponDiscount,
        walletUsed: 0,
        grandTotal,
        estimatedDeliveryTime: null as any,
        actualDeliveryTime: null,
        instructions: '',
        rating: {
          restaurantRating: 0,
          foodRating: 0,
          deliveryRating: 0,
          review: '',
          reviewImages: [],
          isRated: false,
        },
        invoiceURL: '',
        cancellationReason: '',
      });

      // Record coupon usage
      if (couponCode) {
        await CouponService.recordUsage(couponCode, user.id, orderId);
      }

      // Clear cart
      await clearCart(user.id);

      // Navigate to order tracking
      router.replace(`/(app)/(orders)/${orderId}`);
    } catch (error) {
      Alert.alert('Order Failed', 'Something went wrong. Please try again.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.surface }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={theme.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>Checkout</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Delivery Address */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>📍 Delivery Address</Text>
            <TouchableOpacity onPress={() => router.push('/(app)/(profile)/addresses')}>
              <Text style={styles.changeText}>Change</Text>
            </TouchableOpacity>
          </View>

          {addressLoading ? (
            <ActivityIndicator color={Palette.primary} />
          ) : addresses.length === 0 ? (
            <TouchableOpacity
              style={[styles.addAddressBtn, { borderColor: Palette.primary }]}
              onPress={() => router.push('/(app)/(profile)/addresses')}
            >
              <Ionicons name="add-circle-outline" size={20} color={Palette.primary} />
              <Text style={[styles.addAddressText, { color: Palette.primary }]}>Add Delivery Address</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ gap: 8 }}>
              {addresses.map((addr) => (
                <TouchableOpacity
                  key={addr.id}
                  style={[
                    styles.addressCard,
                    {
                      backgroundColor: theme.card,
                      borderColor: selectedAddressId === addr.id ? Palette.primary : theme.border,
                      borderWidth: selectedAddressId === addr.id ? 2 : 1,
                    },
                  ]}
                  onPress={() => setSelectedAddressId(addr.id)}
                >
                  <View style={styles.addressRow}>
                    <View style={[styles.addressTypeIcon, { backgroundColor: Palette.primarySurface }]}>
                      <Text>{addr.type === 'home' ? '🏠' : addr.type === 'work' ? '🏢' : '📍'}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.addressLabel, { color: theme.textPrimary }]}>{addr.label}</Text>
                      <Text style={[styles.addressText, { color: theme.textSecondary }]} numberOfLines={2}>
                        {addr.addressLine1}, {addr.city} - {addr.pincode}
                      </Text>
                    </View>
                    {selectedAddressId === addr.id && (
                      <Ionicons name="checkmark-circle" size={22} color={Palette.primary} />
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Payment Method */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>💳 Payment Method</Text>
          <View style={{ gap: 8, marginTop: 12 }}>
            {PAYMENT_METHODS.map((method) => (
              <TouchableOpacity
                key={method.id}
                style={[
                  styles.paymentCard,
                  {
                    backgroundColor: theme.card,
                    borderColor: paymentMethod === method.id ? Palette.primary : theme.border,
                    borderWidth: paymentMethod === method.id ? 2 : 1,
                  },
                ]}
                onPress={() => setPaymentMethod(method.id as PaymentMethod)}
              >
                <Text style={styles.paymentEmoji}>{method.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.paymentLabel, { color: theme.textPrimary }]}>{method.label}</Text>
                  <Text style={[styles.paymentSubtitle, { color: theme.textSecondary }]}>{method.subtitle}</Text>
                </View>
                {paymentMethod === method.id && (
                  <Ionicons name="checkmark-circle" size={22} color={Palette.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Order Summary */}
        <View style={[styles.billSection, { backgroundColor: theme.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>📋 Order Summary</Text>
          <View style={{ marginTop: 12, gap: 10 }}>
            <View style={styles.billRow}>
              <Text style={[styles.billLabel, { color: theme.textSecondary }]}>Item Total</Text>
              <Text style={[styles.billValue, { color: theme.textPrimary }]}>₹{cartSubtotal.toFixed(0)}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={[styles.billLabel, { color: theme.textSecondary }]}>Delivery Fee</Text>
              <Text style={[styles.billValue, { color: deliveryFee === 0 ? Palette.success : theme.textPrimary }]}>
                {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
              </Text>
            </View>
            <View style={styles.billRow}>
              <Text style={[styles.billLabel, { color: theme.textSecondary }]}>Platform Fee</Text>
              <Text style={[styles.billValue, { color: theme.textPrimary }]}>₹{platformFee}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={[styles.billLabel, { color: theme.textSecondary }]}>Taxes</Text>
              <Text style={[styles.billValue, { color: theme.textPrimary }]}>₹{tax.toFixed(0)}</Text>
            </View>
            {couponDiscount > 0 && (
              <View style={styles.billRow}>
                <Text style={[styles.billLabel, { color: Palette.success }]}>Coupon ({couponCode})</Text>
                <Text style={[styles.billValue, { color: Palette.success }]}>-₹{couponDiscount}</Text>
              </View>
            )}
            <View style={[styles.billDivider, { backgroundColor: theme.divider }]} />
            <View style={styles.billRow}>
              <Text style={[styles.grandTotalLabel, { color: theme.textPrimary }]}>Grand Total</Text>
              <Text style={[styles.grandTotalValue, { color: Palette.primary }]}>₹{grandTotal.toFixed(0)}</Text>
            </View>
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Place Order Button */}
      <View style={[styles.bottomBar, { backgroundColor: theme.surface }]}>
        <TouchableOpacity
          onPress={handlePlaceOrder}
          disabled={isPlacingOrder || !selectedAddressId}
          activeOpacity={0.9}
          style={{ width: '100%' }}
        >
          <LinearGradient
            colors={[Palette.primary, Palette.primaryLight]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={[styles.placeOrderBtn, { opacity: !selectedAddressId ? 0.6 : 1 }]}
          >
            {isPlacingOrder ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.placeOrderText}>Place Order • ₹{grandTotal.toFixed(0)}</Text>
                <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 28,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
    ...Shadow.sm,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800' },
  section: { paddingHorizontal: 16, paddingTop: 20 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  changeText: { fontSize: 14, color: Palette.primary, fontWeight: '600' },
  addAddressBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 2, borderStyle: 'dashed', borderRadius: 14,
    padding: 16, justifyContent: 'center',
  },
  addAddressText: { fontSize: 15, fontWeight: '600' },
  addressCard: { borderRadius: 14, padding: 14, ...Shadow.sm },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  addressTypeIcon: { width: 40, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  addressLabel: { fontSize: 14, fontWeight: '700' },
  addressText: { fontSize: 13, marginTop: 2, lineHeight: 18 },
  paymentCard: { borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, ...Shadow.sm },
  paymentEmoji: { fontSize: 24 },
  paymentLabel: { fontSize: 15, fontWeight: '600' },
  paymentSubtitle: { fontSize: 12, marginTop: 2 },
  billSection: { marginHorizontal: 16, marginTop: 20, borderRadius: 16, padding: 16, ...Shadow.sm },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  billLabel: { fontSize: 14 },
  billValue: { fontSize: 14, fontWeight: '600' },
  billDivider: { height: 1 },
  grandTotalLabel: { fontSize: 16, fontWeight: '700' },
  grandTotalValue: { fontSize: 18, fontWeight: '800' },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 16, paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 12,
    ...Shadow.xl,
  },
  placeOrderBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 10, height: 56, borderRadius: 16,
    ...Shadow.brand,
  },
  placeOrderText: { fontSize: 17, fontWeight: '700', color: '#fff' },
});
