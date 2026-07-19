import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, SectionList,
  ActivityIndicator, Platform, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { useTheme } from '../../../../src/theme/ThemeProvider';
import { useAuthStore } from '../../../../src/store/authStore';
import { useCartStore } from '../../../../src/store/cartStore';
import { RestaurantService } from '../../../../src/firebase/services/RestaurantService';
import { FoodService } from '../../../../src/firebase/services/FoodService';
import { Palette } from '../../../../src/theme/colors';
import { Shadow } from '../../../../src/theme/tokens';
import { Food, FoodCategory } from '../../../../src/types';

const HEADER_IMAGE_HEIGHT = 240;
const AnimatedSectionList = Animated.createAnimatedComponent(SectionList);

// ─── Food Item Row ────────────────────────────────────────────────────────────
const FoodItemRow = ({
  item,
  onAdd,
  onRemove,
  quantity,
}: {
  item: Food;
  onAdd: () => void;
  onRemove: () => void;
  quantity: number;
}) => {
  const { theme } = useTheme();
  return (
    <View style={[styles.foodRow, { borderBottomColor: theme.divider }]}>
      {/* Veg/Non-veg indicator */}
      <View style={[styles.vegIndicator, { borderColor: item.isVeg ? Palette.veg : Palette.nonVeg }]}>
        <View style={[styles.vegDot, { backgroundColor: item.isVeg ? Palette.veg : Palette.nonVeg }]} />
      </View>

      <View style={styles.foodDetails}>
        <View style={styles.foodNameRow}>
          <Text style={[styles.foodName, { color: theme.textPrimary }]} numberOfLines={2}>
            {item.name}
          </Text>
          {item.isBestseller && (
            <View style={styles.bestsellerBadge}>
              <Text style={styles.bestsellerText}>⭐ Bestseller</Text>
            </View>
          )}
        </View>
        <Text style={[styles.foodDesc, { color: theme.textSecondary }]} numberOfLines={2}>
          {item.description}
        </Text>
        <View style={styles.foodPriceRow}>
          <Text style={[styles.foodPrice, { color: theme.textPrimary }]}>₹{item.price}</Text>
          {item.originalPrice > item.price && (
            <Text style={styles.originalPrice}>₹{item.originalPrice}</Text>
          )}
        </View>
      </View>

      {/* Food Image + Add Button */}
      <View style={styles.foodRight}>
        <Image
          source={{ uri: item.imageURL }}
          style={styles.foodImage}
          contentFit="cover"
          transition={200}
        />
        <View style={styles.addContainer}>
          {quantity > 0 ? (
            <View style={styles.quantityControl}>
              <TouchableOpacity style={styles.qtyBtn} onPress={onRemove}>
                <Ionicons name="remove" size={16} color={Palette.primary} />
              </TouchableOpacity>
              <Text style={styles.qtyText}>{quantity}</Text>
              <TouchableOpacity style={styles.qtyBtn} onPress={onAdd}>
                <Ionicons name="add" size={16} color={Palette.primary} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.addButton} onPress={onAdd}>
              <Text style={styles.addButtonText}>ADD</Text>
              <Ionicons name="add" size={14} color={Palette.primary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

// ─── Restaurant Detail Screen ─────────────────────────────────────────────────
export default function RestaurantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { theme } = useTheme();
  const { user } = useAuthStore();
  const { addItem, removeItem, getItemQuantity, cart } = useCartStore();
  const scrollY = useSharedValue(0);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  // Queries
  const { data: restaurant, isLoading: restaurantLoading } = useQuery({
    queryKey: ['restaurant', id],
    queryFn: () => RestaurantService.getRestaurant(id!),
    enabled: !!id,
  });

  const { data: foods = [], isLoading: foodsLoading } = useQuery({
    queryKey: ['foods', id],
    queryFn: () => FoodService.getFoodsByRestaurant(id!),
    enabled: !!id,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['food-categories', id],
    queryFn: () => FoodService.getCategoriesByRestaurant(id!),
    enabled: !!id,
  });

  // Group foods by category
  const sections = categories.map((cat) => ({
    title: cat.name,
    data: foods.filter((f) => f.categoryId === cat.id),
  })).filter((s) => s.data.length > 0);

  // Add uncategorized
  const uncategorized = foods.filter((f) => !categories.some((c) => c.id === f.categoryId));
  if (uncategorized.length > 0) {
    sections.push({ title: 'Other Items', data: uncategorized });
  }

  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  const imageAnimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, HEADER_IMAGE_HEIGHT], [1, 0], Extrapolation.CLAMP),
    transform: [
      {
        translateY: interpolate(
          scrollY.value, [0, HEADER_IMAGE_HEIGHT], [0, -HEADER_IMAGE_HEIGHT / 2],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  const headerBgAnimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [HEADER_IMAGE_HEIGHT - 80, HEADER_IMAGE_HEIGHT], [0, 1], Extrapolation.CLAMP),
  }));

  const handleAddItem = async (food: Food) => {
    if (!user) return;
    if (cart?.restaurantId && cart.restaurantId !== food.restaurantId) {
      Alert.alert(
        'Start New Cart?',
        'Your cart has items from another restaurant. Clear cart to add items from this restaurant?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Clear & Add',
            style: 'destructive',
            onPress: async () => {
              await useCartStore.getState().clearCart(user.id);
              await addItem(
                user.id,
                { foodId: food.id, foodName: food.name, foodImageURL: food.imageURL,
                  restaurantId: food.restaurantId, restaurantName: restaurant?.name ?? '',
                  price: food.price, originalPrice: food.originalPrice, quantity: 1,
                  selectedCustomizations: [], instructions: '', isVeg: food.isVeg },
                food.restaurantId,
                restaurant?.name ?? '',
              );
            },
          },
        ],
      );
      return;
    }

    await addItem(
      user.id,
      { foodId: food.id, foodName: food.name, foodImageURL: food.imageURL,
        restaurantId: food.restaurantId, restaurantName: restaurant?.name ?? '',
        price: food.price, originalPrice: food.originalPrice, quantity: 1,
        selectedCustomizations: [], instructions: '', isVeg: food.isVeg },
      food.restaurantId,
      restaurant?.name ?? '',
    );
  };

  const handleRemoveItem = async (food: Food) => {
    if (!user || !cart) return;
    const item = cart.items.find((i) => i.foodId === food.id);
    if (item) await removeItem(user.id, item.id);
  };

  const cartItemCount = useCartStore((s) => s.itemCount());
  const cartSubtotal = useCartStore((s) => s.subtotal());

  if (restaurantLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
        <ActivityIndicator color={Palette.primary} size="large" />
      </View>
    );
  }

  if (!restaurant) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.textPrimary }}>Restaurant not found</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Animated Cover Image */}
      <Animated.View style={[styles.coverImage, imageAnimStyle]}>
        <Image
          source={{ uri: restaurant.coverImageURL }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        <View style={styles.coverOverlay} />
      </Animated.View>

      {/* Sticky Header */}
      <Animated.View style={[styles.stickyHeader, { backgroundColor: theme.background }, headerBgAnimStyle]}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={theme.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.stickyTitle, { color: theme.textPrimary }]} numberOfLines={1}>
          {restaurant.name}
        </Text>
        <View style={{ width: 40 }} />
      </Animated.View>

      {/* Back Button (floating) */}
      <TouchableOpacity
        style={[styles.floatingBack, { backgroundColor: 'rgba(0,0,0,0.4)' }]}
        onPress={() => router.back()}
      >
        <Ionicons name="arrow-back" size={22} color="#fff" />
      </TouchableOpacity>

      {/* SectionList */}
      <AnimatedSectionList
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        sections={sections}
        keyExtractor={(item: any) => item.id}
        stickySectionHeadersEnabled
        ListHeaderComponent={
          <View>
            {/* Spacer for cover image */}
            <View style={{ height: HEADER_IMAGE_HEIGHT - 40 }} />

            {/* Restaurant Info Card */}
            <View style={[styles.restaurantCard, { backgroundColor: theme.surface }]}>
              <View style={styles.restaurantHeader}>
                <Image source={{ uri: restaurant.logoURL }} style={styles.logo} contentFit="cover" />
                <View style={styles.restaurantTitleGroup}>
                  <Text style={[styles.restaurantName, { color: theme.textPrimary }]}>{restaurant.name}</Text>
                  <Text style={[styles.cuisineTypes, { color: theme.textSecondary }]}>
                    {restaurant.cuisineTypes.join(' • ')}
                  </Text>
                </View>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>⭐ {restaurant.rating.toFixed(1)}</Text>
                  <Text style={[styles.statLabel, { color: theme.textTertiary }]}>
                    {restaurant.totalRatings.toLocaleString()} ratings
                  </Text>
                </View>
                <View style={[styles.statDivider, { backgroundColor: theme.divider }]} />
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: theme.textPrimary }]}>{restaurant.avgDeliveryTime} min</Text>
                  <Text style={[styles.statLabel, { color: theme.textTertiary }]}>Delivery time</Text>
                </View>
                <View style={[styles.statDivider, { backgroundColor: theme.divider }]} />
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: theme.textPrimary }]}>
                    ₹{restaurant.minOrderAmount}
                  </Text>
                  <Text style={[styles.statLabel, { color: theme.textTertiary }]}>Min order</Text>
                </View>
              </View>

              {/* Open/Closed */}
              <View style={[styles.statusBadge, { backgroundColor: restaurant.isOpen ? Palette.successLight : Palette.errorLight }]}>
                <View style={[styles.statusDot, { backgroundColor: restaurant.isOpen ? Palette.success : Palette.error }]} />
                <Text style={[styles.statusText, { color: restaurant.isOpen ? Palette.success : Palette.error }]}>
                  {restaurant.isOpen ? 'Open Now' : 'Currently Closed'}
                </Text>
              </View>
            </View>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View style={[styles.sectionHeader, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>{section.title}</Text>
          </View>
        )}
        renderItem={({ item }: { item: Food }) => (
          <FoodItemRow
            item={item}
            quantity={getItemQuantity(item.id)}
            onAdd={() => handleAddItem(item)}
            onRemove={() => handleRemoveItem(item)}
          />
        )}
        contentContainerStyle={{ paddingBottom: cartItemCount > 0 ? 100 : 20 }}
      />

      {/* Cart CTA */}
      {cartItemCount > 0 && (
        <TouchableOpacity
          style={styles.cartCTA}
          onPress={() => router.push('/(app)/(cart)')}
          activeOpacity={0.9}
        >
          <View style={styles.cartCTALeft}>
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cartItemCount}</Text>
            </View>
            <Text style={styles.cartCTAText}>View Cart</Text>
          </View>
          <Text style={styles.cartSubtotal}>₹{cartSubtotal.toFixed(0)}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  coverImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: HEADER_IMAGE_HEIGHT,
    zIndex: 0,
  },
  coverOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  stickyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 56 : 28,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  stickyTitle: { fontSize: 17, fontWeight: '700', flex: 1, textAlign: 'center' },
  backButton: { width: 40, height: 40, justifyContent: 'center' },
  floatingBack: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 56 : 28,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  restaurantCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 16,
    ...Shadow.md,
  },
  restaurantHeader: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  logo: { width: 56, height: 56, borderRadius: 12 },
  restaurantTitleGroup: { flex: 1 },
  restaurantName: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  cuisineTypes: { fontSize: 13, marginTop: 2 },
  statsRow: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    overflow: 'hidden',
  },
  statItem: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  statValue: { fontSize: 16, fontWeight: '700', color: Palette.accentGreen },
  statLabel: { fontSize: 11, marginTop: 2 },
  statDivider: { width: 1 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 13, fontWeight: '600' },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 8,
    borderTopColor: 'transparent',
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  foodRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    gap: 12,
    alignItems: 'flex-start',
  },
  vegIndicator: {
    width: 16,
    height: 16,
    borderRadius: 3,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
    flexShrink: 0,
  },
  vegDot: { width: 7, height: 7, borderRadius: 3.5 },
  foodDetails: { flex: 1 },
  foodNameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  foodName: { fontSize: 15, fontWeight: '600', flex: 1 },
  bestsellerBadge: {
    backgroundColor: Palette.warningLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  bestsellerText: { fontSize: 10, color: '#B8860B', fontWeight: '600' },
  foodDesc: { fontSize: 12, lineHeight: 18, marginTop: 4 },
  foodPriceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  foodPrice: { fontSize: 16, fontWeight: '700' },
  originalPrice: { fontSize: 13, color: Palette.gray400, textDecorationLine: 'line-through' },
  foodRight: { alignItems: 'center', gap: 8 },
  foodImage: { width: 90, height: 80, borderRadius: 12 },
  addContainer: { width: 90 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Palette.primary,
    borderRadius: 8,
    paddingVertical: 6,
    gap: 2,
    backgroundColor: Palette.primarySurface,
  },
  addButtonText: { fontSize: 13, fontWeight: '700', color: Palette.primary },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: Palette.primary,
    borderRadius: 8,
    backgroundColor: Palette.primarySurface,
  },
  qtyBtn: { padding: 8 },
  qtyText: { fontSize: 15, fontWeight: '700', color: Palette.primary },
  cartCTA: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 34 : 16,
    left: 16,
    right: 16,
    backgroundColor: Palette.primary,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    ...Shadow.brand,
  },
  cartCTALeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cartBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadgeText: { fontSize: 13, fontWeight: '700', color: '#fff' },
  cartCTAText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  cartSubtotal: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
