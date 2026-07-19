import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { useAuthStore } from '../../../src/store/authStore';
import { useCartStore } from '../../../src/store/cartStore';
import { Palette } from '../../../src/theme/colors';
import { Shadow } from '../../../src/theme/tokens';
import { CartItem } from '../../../src/types';
import { CouponService } from '../../../src/firebase/services/CouponService';

// ─── Cart Item Row ─────────────────────────────────────────────────────────────
const CartItemRow = ({
  item,
  onIncrease,
  onDecrease,
  onUpdateInstructions,
}: {
  item: CartItem;
  onIncrease: () => void;
  onDecrease: () => void;
  onUpdateInstructions: (text: string) => void;
}) => {
  const { theme } = useTheme();
  const [showInstructions, setShowInstructions] = useState(false);
  const [instructions, setInstructions] = useState(item.instructions);

  return (
    <View style={[styles.cartItemCard, { backgroundColor: theme.card }]}>
      <View style={styles.cartItemRow}>
        {/* Veg indicator */}
        <View style={[styles.vegIndicator, { borderColor: item.isVeg ? Palette.veg : Palette.nonVeg }]}>
          <View style={[styles.vegDot, { backgroundColor: item.isVeg ? Palette.veg : Palette.nonVeg }]} />
        </View>

        <Image source={{ uri: item.foodImageURL }} style={styles.itemImage} contentFit="cover" />

        <View style={styles.itemInfo}>
          <Text style={[styles.itemName, { color: theme.textPrimary }]} numberOfLines={2}>{item.foodName}</Text>
          {item.selectedCustomizations.length > 0 && (
            <Text style={[styles.customization, { color: theme.textSecondary }]} numberOfLines={1}>
              {item.selectedCustomizations.map((c) => c.optionName).join(', ')}
            </Text>
          )}
          <Text style={[styles.itemPrice, { color: theme.textPrimary }]}>₹{item.totalPrice.toFixed(0)}</Text>
        </View>

        <View style={styles.quantityControl}>
          <TouchableOpacity style={styles.qtyBtn} onPress={onDecrease}>
            <Ionicons name="remove" size={16} color={Palette.primary} />
          </TouchableOpacity>
          <Text style={styles.qtyText}>{item.quantity}</Text>
          <TouchableOpacity style={styles.qtyBtn} onPress={onIncrease}>
            <Ionicons name="add" size={16} color={Palette.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Instructions Toggle */}
      <TouchableOpacity
        style={styles.instructionToggle}
        onPress={() => setShowInstructions(!showInstructions)}
      >
        <Text style={[styles.instructionToggleText, { color: Palette.primary }]}>
          {showInstructions ? '▲' : '▼'} Add cooking instructions
        </Text>
      </TouchableOpacity>

      {showInstructions && (
        <TextInput
          style={[styles.instructionInput, { color: theme.textPrimary, borderColor: theme.border }]}
          placeholder="e.g. Less spicy, no onion..."
          placeholderTextColor={theme.placeholder}
          value={instructions}
          onChangeText={(text) => {
            setInstructions(text);
            onUpdateInstructions(text);
          }}
          multiline
          maxLength={150}
        />
      )}
    </View>
  );
};

// ─── Cart Screen ───────────────────────────────────────────────────────────────
export default function CartScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { user } = useAuthStore();
  const cart = useCartStore((s) => s.cart);
  const { updateQuantity, removeItem, updateInstructions, subtotal } = useCartStore();
  const cartSubtotal = subtotal();

  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMessage, setCouponMessage] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');

  // Pricing
  const DELIVERY_FEE = cartSubtotal > 299 ? 0 : 49;
  const PLATFORM_FEE = 5;
  const TAX_RATE = 0.05;
  const tax = cartSubtotal * TAX_RATE;
  const grandTotal = cartSubtotal + DELIVERY_FEE + PLATFORM_FEE + tax - couponDiscount;

  const handleApplyCoupon = async () => {
    if (!couponCode.trim() || !user || !cart) return;
    setCouponLoading(true);
    setCouponMessage('');
    try {
      const result = await CouponService.validateCoupon(
        couponCode,
        user.id,
        cartSubtotal,
        cart.restaurantId,
      );
      if (result.valid) {
        setCouponDiscount(result.discount);
        setAppliedCoupon(couponCode.toUpperCase());
        setCouponMessage(result.message);
      } else {
        setCouponMessage(result.message);
        setCouponDiscount(0);
        setAppliedCoupon('');
      }
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode('');
    setCouponDiscount(0);
    setCouponMessage('');
    setAppliedCoupon('');
  };

  if (!cart || cart.items.length === 0) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: theme.background }]}>
        <Text style={styles.emptyEmoji}>🛒</Text>
        <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>Your cart is empty</Text>
        <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
          Add items from a restaurant to get started
        </Text>
        <TouchableOpacity
          style={styles.browseButton}
          onPress={() => router.push('/(app)/(restaurants)')}
        >
          <LinearGradient
            colors={[Palette.primary, Palette.primaryLight]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.browseGradient}
          >
            <Text style={styles.browseText}>Browse Restaurants</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.surface }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={theme.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>Your Cart</Text>
        <Text style={[styles.restaurantLabel, { color: theme.textSecondary }]} numberOfLines={1}>
          {cart.restaurantName}
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Cart Items */}
        <View style={styles.section}>
          {cart.items.map((item) => (
            <CartItemRow
              key={item.id}
              item={item}
              onIncrease={() => updateQuantity(user!.uid, item.id, item.quantity + 1)}
              onDecrease={() =>
                item.quantity === 1
                  ? removeItem(user!.uid, item.id)
                  : updateQuantity(user!.uid, item.id, item.quantity - 1)
              }
              onUpdateInstructions={(text) => updateInstructions(user!.uid, item.id, text)}
            />
          ))}
        </View>

        {/* Coupon */}
        <View style={[styles.couponSection, { backgroundColor: theme.card }]}>
          <View style={styles.couponHeader}>
            <Ionicons name="pricetag-outline" size={18} color={Palette.primary} />
            <Text style={[styles.couponTitle, { color: theme.textPrimary }]}>Apply Coupon</Text>
          </View>
          {appliedCoupon ? (
            <View style={styles.appliedCoupon}>
              <View style={styles.appliedCouponLeft}>
                <Text style={styles.appliedCouponCode}>{appliedCoupon}</Text>
                <Text style={[styles.appliedCouponSave, { color: Palette.success }]}>
                  You saved ₹{couponDiscount.toFixed(0)}!
                </Text>
              </View>
              <TouchableOpacity onPress={handleRemoveCoupon}>
                <Ionicons name="close-circle" size={22} color={Palette.error} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.couponInputRow}>
              <TextInput
                style={[styles.couponInput, { color: theme.textPrimary, borderColor: theme.border }]}
                placeholder="Enter coupon code"
                placeholderTextColor={theme.placeholder}
                value={couponCode}
                onChangeText={setCouponCode}
                autoCapitalize="characters"
              />
              <TouchableOpacity
                style={styles.applyBtn}
                onPress={handleApplyCoupon}
                disabled={couponLoading || !couponCode.trim()}
              >
                {couponLoading ? (
                  <ActivityIndicator color={Palette.primary} size="small" />
                ) : (
                  <Text style={styles.applyBtnText}>Apply</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
          {couponMessage && !appliedCoupon && (
            <Text style={[styles.couponError, { color: Palette.error }]}>{couponMessage}</Text>
          )}
        </View>

        {/* Bill Summary */}
        <View style={[styles.billSection, { backgroundColor: theme.card }]}>
          <Text style={[styles.billTitle, { color: theme.textPrimary }]}>Bill Summary</Text>

          <View style={styles.billRow}>
            <Text style={[styles.billLabel, { color: theme.textSecondary }]}>Item Total</Text>
            <Text style={[styles.billValue, { color: theme.textPrimary }]}>₹{cartSubtotal.toFixed(0)}</Text>
          </View>

          <View style={styles.billRow}>
            <View style={styles.billLabelRow}>
              <Text style={[styles.billLabel, { color: theme.textSecondary }]}>Delivery Fee</Text>
              {DELIVERY_FEE === 0 && (
                <View style={styles.freeBadge}>
                  <Text style={styles.freeBadgeText}>FREE</Text>
                </View>
              )}
            </View>
            <Text style={[styles.billValue, { color: DELIVERY_FEE === 0 ? Palette.success : theme.textPrimary }]}>
              {DELIVERY_FEE === 0 ? '₹0' : `₹${DELIVERY_FEE}`}
            </Text>
          </View>

          <View style={styles.billRow}>
            <Text style={[styles.billLabel, { color: theme.textSecondary }]}>Platform Fee</Text>
            <Text style={[styles.billValue, { color: theme.textPrimary }]}>₹{PLATFORM_FEE}</Text>
          </View>

          <View style={styles.billRow}>
            <Text style={[styles.billLabel, { color: theme.textSecondary }]}>Taxes & Charges</Text>
            <Text style={[styles.billValue, { color: theme.textPrimary }]}>₹{tax.toFixed(0)}</Text>
          </View>

          {couponDiscount > 0 && (
            <View style={styles.billRow}>
              <Text style={[styles.billLabel, { color: Palette.success }]}>Coupon Discount</Text>
              <Text style={[styles.billValue, { color: Palette.success }]}>-₹{couponDiscount.toFixed(0)}</Text>
            </View>
          )}

          <View style={[styles.billDivider, { backgroundColor: theme.divider }]} />

          <View style={styles.billRow}>
            <Text style={[styles.grandTotalLabel, { color: theme.textPrimary }]}>Grand Total</Text>
            <Text style={[styles.grandTotalValue, { color: Palette.primary }]}>₹{grandTotal.toFixed(0)}</Text>
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Checkout Button */}
      <View style={[styles.checkoutBar, { backgroundColor: theme.surface }]}>
        <View>
          <Text style={[styles.checkoutTotal, { color: theme.textPrimary }]}>₹{grandTotal.toFixed(0)}</Text>
          <Text style={[styles.checkoutTotalLabel, { color: theme.textSecondary }]}>Total including taxes</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push({
            pathname: '/(app)/(orders)/checkout',
            params: {
              grandTotal: grandTotal.toFixed(0),
              couponCode: appliedCoupon,
              couponDiscount: couponDiscount.toFixed(0),
              deliveryFee: DELIVERY_FEE.toString(),
              platformFee: PLATFORM_FEE.toString(),
              tax: tax.toFixed(0),
            },
          })}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={[Palette.primary, Palette.primaryLight]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.checkoutBtn}
          >
            <Text style={styles.checkoutBtnText}>Proceed to Checkout</Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, paddingHorizontal: 32 },
  emptyEmoji: { fontSize: 64 },
  emptyTitle: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  emptySubtitle: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  browseButton: {},
  browseGradient: { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14 },
  browseText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  header: {
    paddingTop: Platform.OS === 'ios' ? 56 : 28,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 4,
    ...Shadow.sm,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { fontSize: 22, fontWeight: '800', marginTop: 4 },
  restaurantLabel: { fontSize: 13 },
  section: { paddingHorizontal: 16, paddingTop: 16, gap: 12 },
  cartItemCard: { borderRadius: 16, padding: 14, gap: 8, ...Shadow.sm },
  cartItemRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  vegIndicator: { width: 16, height: 16, borderRadius: 3, borderWidth: 1.5, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  vegDot: { width: 7, height: 7, borderRadius: 3.5 },
  itemImage: { width: 60, height: 60, borderRadius: 10 },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: '600', lineHeight: 20 },
  customization: { fontSize: 12, marginTop: 2 },
  itemPrice: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Palette.primary,
    borderRadius: 8,
    backgroundColor: Palette.primarySurface,
    flexShrink: 0,
  },
  qtyBtn: { padding: 8 },
  qtyText: { fontSize: 15, fontWeight: '700', color: Palette.primary, minWidth: 24, textAlign: 'center' },
  instructionToggle: { paddingVertical: 4 },
  instructionToggleText: { fontSize: 13, fontWeight: '500' },
  instructionInput: {
    borderWidth: 1, borderRadius: 10, padding: 10,
    fontSize: 13, minHeight: 60, textAlignVertical: 'top',
  },
  couponSection: { marginHorizontal: 16, marginTop: 16, borderRadius: 16, padding: 16, gap: 12, ...Shadow.sm },
  couponHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  couponTitle: { fontSize: 15, fontWeight: '700' },
  couponInputRow: { flexDirection: 'row', gap: 10 },
  couponInput: {
    flex: 1, borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12,
    height: 44, fontSize: 14, fontWeight: '600', letterSpacing: 1,
  },
  applyBtn: {
    paddingHorizontal: 20, height: 44, borderRadius: 10,
    backgroundColor: Palette.primarySurface, justifyContent: 'center',
  },
  applyBtnText: { color: Palette.primary, fontWeight: '700', fontSize: 14 },
  couponError: { fontSize: 12, marginTop: -4 },
  appliedCoupon: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  appliedCouponLeft: { gap: 2 },
  appliedCouponCode: { fontSize: 14, fontWeight: '700', color: Palette.primary },
  appliedCouponSave: { fontSize: 12, fontWeight: '600' },
  billSection: { marginHorizontal: 16, marginTop: 16, borderRadius: 16, padding: 16, gap: 12, ...Shadow.sm },
  billTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  billLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  billLabel: { fontSize: 14 },
  billValue: { fontSize: 14, fontWeight: '600' },
  freeBadge: { backgroundColor: Palette.successLight, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  freeBadgeText: { fontSize: 10, color: Palette.success, fontWeight: '700' },
  billDivider: { height: 1 },
  grandTotalLabel: { fontSize: 16, fontWeight: '700' },
  grandTotalValue: { fontSize: 18, fontWeight: '800' },
  checkoutBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 12,
    ...Shadow.xl,
  },
  checkoutTotal: { fontSize: 18, fontWeight: '800' },
  checkoutTotalLabel: { fontSize: 12 },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
  },
  checkoutBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});
