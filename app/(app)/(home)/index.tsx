import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Dimensions,
  RefreshControl,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { FlashList } from '@shopify/flash-list';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { useAuthStore } from '../../../src/store/authStore';
import { useAppStore } from '../../../src/store/appStore';
import { RestaurantService } from '../../../src/firebase/services/RestaurantService';
import { FoodService } from '../../../src/firebase/services/FoodService';
import { BannerService } from '../../../src/firebase/services/BannerService';
import { RestaurantCategoryService } from '../../../src/firebase/services/RestaurantCategoryService';
import { Palette } from '../../../src/theme/colors';
import { Restaurant, Food, Banner } from '../../../src/types';
import { Spacing, Shadow, Radius, FontSize } from '../../../src/theme/tokens';

const { width } = Dimensions.get('window');
const HEADER_HEIGHT = 160;
const BANNER_HEIGHT = 160;

const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);

// ─── Skeleton Shimmer ──────────────────────────────────────────────────────────
const SkeletonBox = ({ width: w, height: h, borderRadius = 8, style = {} }: any) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        { width: w, height: h, borderRadius, backgroundColor: theme.backgroundTertiary },
        style,
      ]}
    />
  );
};

// ─── Restaurant Card ──────────────────────────────────────────────────────────
const RestaurantCard = ({ item, onPress }: { item: Restaurant; onPress: () => void }) => {
  const { theme } = useTheme();
  return (
    <TouchableOpacity style={[styles.restaurantCard, { backgroundColor: theme.card }]} onPress={onPress} activeOpacity={0.92}>
      <View style={styles.restaurantImageWrapper}>
        <Image
          source={{ uri: item.coverImageURL }}
          style={styles.restaurantImage}
          contentFit="cover"
          transition={300}
          placeholder={{ uri: 'https://placehold.co/300x160/FF5A00/fff.png' }}
        />
        {item.offerIds?.length > 0 && (
          <View style={styles.offerBadge}>
            <Text style={styles.offerBadgeText}>🎁 OFFER</Text>
          </View>
        )}
        {!item.isOpen && (
          <View style={styles.closedOverlay}>
            <Text style={styles.closedText}>Currently Closed</Text>
          </View>
        )}
      </View>
      <View style={styles.restaurantInfo}>
        <View style={styles.restaurantRow}>
          <Text style={[styles.restaurantName, { color: theme.textPrimary }]} numberOfLines={1}>
            {item.name}
          </Text>
          <View style={styles.ratingBadge}>
            <Text style={styles.ratingText}>⭐ {item.rating.toFixed(1)}</Text>
          </View>
        </View>
        <Text style={[styles.cuisineText, { color: theme.textSecondary }]} numberOfLines={1}>
          {item.cuisineTypes.join(' • ')}
        </Text>
        <View style={styles.restaurantMeta}>
          <View style={styles.metaItem}>
            <Ionicons name="time-outline" size={12} color={theme.textTertiary} />
            <Text style={[styles.metaText, { color: theme.textTertiary }]}>{item.avgDeliveryTime} min</Text>
          </View>
          <View style={styles.metaDot} />
          <View style={styles.metaItem}>
            <Ionicons name="location-outline" size={12} color={theme.textTertiary} />
            <Text style={[styles.metaText, { color: theme.textTertiary }]}>
              {item.distance ? `${item.distance.toFixed(1)} km` : 'Nearby'}
            </Text>
          </View>
          <View style={styles.metaDot} />
          <Text style={[styles.metaText, { color: theme.textTertiary }]}>
            ₹{item.deliveryFee === 0 ? 'Free Delivery' : `${item.deliveryFee} delivery`}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ─── Category Chip ─────────────────────────────────────────────────────────────
const CategoryChip = ({
  emoji,
  label,
  active,
  onPress,
}: {
  emoji: string;
  label: string;
  active: boolean;
  onPress: () => void;
}) => {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      style={[
        styles.categoryChip,
        {
          backgroundColor: active ? Palette.primary : theme.card,
          borderColor: active ? Palette.primary : theme.border,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <Text style={styles.chipEmoji}>{emoji}</Text>
      <Text style={[styles.chipLabel, { color: active ? '#fff' : theme.textPrimary }]}>{label}</Text>
    </TouchableOpacity>
  );
};

// ─── Banner Carousel ───────────────────────────────────────────────────────────
const BannerCarousel = ({ banners }: { banners: Banner[] }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  // Auto-scroll
  React.useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      const next = (activeIndex + 1) % banners.length;
      setActiveIndex(next);
      scrollRef.current?.scrollTo({ x: next * (width - 32), animated: true });
    }, 3000);
    return () => clearInterval(interval);
  }, [activeIndex, banners.length]);

  if (!banners.length) {
    return (
      <LinearGradient
        colors={[Palette.primary, '#FF8C00']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.defaultBanner}
      >
        <Text style={styles.defaultBannerTitle}>🍔 Order Now!</Text>
        <Text style={styles.defaultBannerSub}>Up to 40% off on your first order</Text>
      </LinearGradient>
    );
  }

  return (
    <View style={styles.bannerWrapper}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / (width - 32));
          setActiveIndex(idx);
        }}
        snapToInterval={width - 32}
        decelerationRate="fast"
      >
        {banners.map((banner, i) => (
          <Image
            key={banner.id}
            source={{ uri: banner.imageURL }}
            style={[styles.bannerImage, { width: width - 32 }]}
            contentFit="cover"
            transition={300}
          />
        ))}
      </ScrollView>
      <View style={styles.bannerDots}>
        {banners.map((_, i) => (
          <View
            key={i}
            style={[
              styles.bannerDot,
              i === activeIndex && styles.bannerDotActive,
            ]}
          />
        ))}
      </View>
    </View>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// HOME SCREEN
// ─────────────────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { emoji: '🍕', label: 'Pizza' },
  { emoji: '🍔', label: 'Burgers' },
  { emoji: '🍣', label: 'Sushi' },
  { emoji: '🍜', label: 'Noodles' },
  { emoji: '🥗', label: 'Salads' },
  { emoji: '🍰', label: 'Desserts' },
  { emoji: '🥤', label: 'Drinks' },
  { emoji: '🌮', label: 'Mexican' },
];

export default function HomeScreen() {
  const { theme, isDark } = useTheme();
  const { user } = useAuthStore();
  const { location } = useAppStore();
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const scrollY = useSharedValue(0);

  // Queries
  const { data: restaurants = [], refetch: refetchRestaurants, isLoading: restaurantsLoading } = useQuery({
    queryKey: ['restaurants', 'home'],
    queryFn: () => RestaurantService.getRestaurants(undefined, 10),
    select: (r) => r.data,
  });

  const { data: trending = [], isLoading: trendingLoading } = useQuery({
    queryKey: ['restaurants', 'trending'],
    queryFn: RestaurantService.getTrendingRestaurants,
  });

  const { data: topRated = [] } = useQuery({
    queryKey: ['restaurants', 'top-rated'],
    queryFn: RestaurantService.getTopRatedRestaurants,
  });

  const { data: trendingFoods = [] } = useQuery({
    queryKey: ['foods', 'trending'],
    queryFn: FoodService.getTrendingFoods,
  });

  const { data: banners = [] } = useQuery({
    queryKey: ['banners'],
    queryFn: () => BannerService.getActiveBanners(),
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetchRestaurants();
    setRefreshing(false);
  }, [refetchRestaurants]);

  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  const headerAnimStyle = useAnimatedStyle(() => ({
    shadowOpacity: interpolate(scrollY.value, [0, 50], [0, 0.15], Extrapolation.CLAMP),
    elevation: interpolate(scrollY.value, [0, 50], [0, 8], Extrapolation.CLAMP),
  }));

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Animated Header */}
      <Animated.View style={[styles.header, { backgroundColor: theme.background }, headerAnimStyle]}>
        {/* Location Row */}
        <View style={styles.locationRow}>
          <View style={styles.locationInfo}>
            <Text style={[styles.locationLabel, { color: theme.textTertiary }]}>Delivering to</Text>
            <TouchableOpacity style={styles.locationPicker} activeOpacity={0.7}>
              <Ionicons name="location" size={16} color={Palette.primary} />
              <Text style={[styles.locationText, { color: theme.textPrimary }]} numberOfLines={1}>
                {location?.city ?? 'Select Location'}
              </Text>
              <Ionicons name="chevron-down" size={14} color={theme.textTertiary} />
            </TouchableOpacity>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: theme.backgroundSecondary }]}
              onPress={() => router.push('/(app)/(home)/search')}
            >
              <Ionicons name="search-outline" size={20} color={theme.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: theme.backgroundSecondary }]}
              onPress={() => router.push('/(app)/(profile)/notifications')}
            >
              <Ionicons name="notifications-outline" size={20} color={theme.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Bar */}
        <TouchableOpacity
          style={[styles.searchBar, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}
          onPress={() => router.push('/(app)/(home)/search')}
          activeOpacity={0.85}
        >
          <Ionicons name="search-outline" size={18} color={theme.textTertiary} />
          <Text style={[styles.searchPlaceholder, { color: theme.placeholder }]}>
            Search restaurants, foods...
          </Text>
          <View style={styles.filterBtn}>
            <Ionicons name="options-outline" size={16} color={Palette.primary} />
          </View>
        </TouchableOpacity>
      </Animated.View>

      {/* Scrollable Content */}
      <AnimatedScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Palette.primary} />
        }
      >
        {/* Greeting */}
        <View style={styles.greetingSection}>
          <Text style={[styles.greeting, { color: theme.textPrimary }]}>
            {greeting()}, {user?.displayName?.split(' ')[0] ?? 'Foodie'}! 👋
          </Text>
          <Text style={[styles.greetingSub, { color: theme.textSecondary }]}>
            What are you craving today?
          </Text>
        </View>

        {/* Banner Carousel */}
        <View style={styles.section}>
          <BannerCarousel banners={banners} />
        </View>

        {/* Category Chips */}
        <View style={styles.categorySection}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
            {CATEGORIES.map((cat) => (
              <CategoryChip
                key={cat.label}
                emoji={cat.emoji}
                label={cat.label}
                active={activeCategory === cat.label}
                onPress={() => setActiveCategory(activeCategory === cat.label ? null : cat.label)}
              />
            ))}
          </ScrollView>
        </View>

        {/* Trending Restaurants */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>🔥 Trending Now</Text>
            <TouchableOpacity onPress={() => router.push('/(app)/(restaurants)')}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>
          {trendingLoading ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalList}>
              {[1, 2, 3].map((i) => (
                <SkeletonBox key={i} width={240} height={200} borderRadius={16} style={{ marginRight: 12 }} />
              ))}
            </ScrollView>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalContent}
            >
              {trending.slice(0, 6).map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.trendingCard, { backgroundColor: theme.card }]}
                  onPress={() => router.push(`/(app)/(restaurants)/${item.id}`)}
                  activeOpacity={0.92}
                >
                  <Image
                    source={{ uri: item.coverImageURL }}
                    style={styles.trendingImage}
                    contentFit="cover"
                    transition={300}
                  />
                  <View style={styles.trendingInfo}>
                    <Text style={[styles.trendingName, { color: theme.textPrimary }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={[styles.trendingMeta, { color: theme.textSecondary }]}>
                      ⭐ {item.rating.toFixed(1)} • {item.avgDeliveryTime} min
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Top Rated */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>⭐ Top Rated</Text>
            <TouchableOpacity onPress={() => router.push('/(app)/(restaurants)')}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>
          {restaurantsLoading ? (
            <View style={{ gap: 12 }}>
              {[1, 2].map((i) => (
                <SkeletonBox key={i} width="100%" height={200} borderRadius={16} />
              ))}
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              {topRated.slice(0, 5).map((item) => (
                <RestaurantCard
                  key={item.id}
                  item={item}
                  onPress={() => router.push(`/(app)/(restaurants)/${item.id}`)}
                />
              ))}
            </View>
          )}
        </View>

        {/* All Restaurants */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>🍽️ All Restaurants</Text>
          </View>
          <View style={{ gap: 12 }}>
            {restaurants.map((item) => (
              <RestaurantCard
                key={item.id}
                item={item}
                onPress={() => router.push(`/(app)/(restaurants)/${item.id}`)}
              />
            ))}
          </View>
        </View>

        <View style={{ height: 100 }} />
      </AnimatedScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: Platform.OS === 'ios' ? 56 : 24,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
    zIndex: 10,
  },
  locationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  locationInfo: { flex: 1 },
  locationLabel: { fontSize: 11, fontWeight: '500', textTransform: 'uppercase', letterSpacing: 0.5 },
  locationPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  locationText: { fontSize: 15, fontWeight: '700', maxWidth: 180 },
  headerActions: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    height: 52,
    gap: 12,
    ...Shadow.sm,
  },
  searchPlaceholder: { flex: 1, fontSize: 14 },
  filterBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Palette.primarySurface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  greetingSection: { paddingHorizontal: 16, paddingTop: 16, gap: 4, marginBottom: 8 },
  greeting: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  greetingSub: { fontSize: 15, fontWeight: '500', opacity: 0.8 },
  section: { paddingHorizontal: 16, paddingTop: 24 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', letterSpacing: -0.2 },
  seeAll: { fontSize: 14, color: Palette.primary, fontWeight: '600' },
  categorySection: { paddingTop: 20 },
  categoryScroll: { paddingHorizontal: 16, gap: 8 },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 30,
    borderWidth: 1.5,
  },
  chipEmoji: { fontSize: 16 },
  chipLabel: { fontSize: 13, fontWeight: '600' },
  bannerWrapper: { position: 'relative', borderRadius: 16, overflow: 'hidden' },
  bannerImage: { height: BANNER_HEIGHT, borderRadius: 16 },
  defaultBanner: {
    height: BANNER_HEIGHT,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  defaultBannerTitle: { fontSize: 24, fontWeight: '800', color: '#fff' },
  defaultBannerSub: { fontSize: 14, color: 'rgba(255,255,255,0.9)' },
  bannerDots: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  bannerDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  bannerDotActive: { width: 20, backgroundColor: '#fff' },
  horizontalList: { paddingLeft: 0 },
  horizontalContent: { gap: 12, paddingRight: 4 },
  trendingCard: {
    width: 200,
    borderRadius: 16,
    overflow: 'hidden',
    ...Shadow.md,
  },
  trendingImage: { width: 200, height: 120 },
  trendingInfo: { padding: 12, gap: 4 },
  trendingName: { fontSize: 14, fontWeight: '700' },
  trendingMeta: { fontSize: 12 },
  restaurantCard: {
    borderRadius: 20,
    overflow: 'hidden',
    ...Shadow.lg,
    marginBottom: 8,
  },
  restaurantImageWrapper: { position: 'relative' },
  restaurantImage: { width: '100%', height: 190 },
  offerBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: Palette.accentGreen,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  offerBadgeText: { fontSize: 11, fontWeight: '700', color: '#fff' },
  closedOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closedText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  restaurantInfo: { padding: 14, gap: 6 },
  restaurantRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  restaurantName: { fontSize: 16, fontWeight: '700', flex: 1, marginRight: 8 },
  ratingBadge: {
    backgroundColor: Palette.accentGreen,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  ratingText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  cuisineText: { fontSize: 13 },
  restaurantMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaText: { fontSize: 12 },
  metaDot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: '#ccc' },
});
