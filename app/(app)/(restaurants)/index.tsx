import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Platform,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { FlashList } from '@shopify/flash-list';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { RestaurantService } from '../../../src/firebase/services/RestaurantService';
import { Palette } from '../../../src/theme/colors';
import { Shadow } from '../../../src/theme/tokens';
import { Restaurant } from '../../../src/types';

const SORT_OPTIONS = [
  { id: 'rating', label: '⭐ Rating' },
  { id: 'deliveryTime', label: '⚡ Fastest' },
  { id: 'popularity', label: '🔥 Popular' },
  { id: 'distance', label: '📍 Nearest' },
];

const FILTER_OPTIONS = [
  { id: 'veg', label: '🥦 Pure Veg' },
  { id: 'offers', label: '🎁 Offers' },
  { id: 'rated4', label: '⭐ 4.0+' },
  { id: 'free_delivery', label: '🚚 Free Delivery' },
];

export default function RestaurantsScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const [sortBy, setSortBy] = useState('rating');
  const [activeFilters, setActiveFilters] = useState<string[]>([]);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteQuery({
      queryKey: ['restaurants', sortBy, activeFilters],
      queryFn: ({ pageParam }: { pageParam: any }) =>
        RestaurantService.getRestaurants(pageParam, 10, { sortBy: sortBy as any }),
      getNextPageParam: (last) => last.hasMore ? last.lastDoc : undefined,
      initialPageParam: undefined,
    });

  const restaurants = data?.pages.flatMap((p) => p.data) ?? [];

  const toggleFilter = (id: string) => {
    setActiveFilters((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id],
    );
  };

  const renderItem = useCallback(
    ({ item }: { item: Restaurant }) => (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: theme.card }]}
        onPress={() => router.push(`/(app)/(restaurants)/${item.id}`)}
        activeOpacity={0.92}
      >
        <View style={styles.imageWrapper}>
          <Image
            source={{ uri: item.coverImageURL }}
            style={styles.coverImage}
            contentFit="cover"
            transition={300}
          />
          {!item.isOpen && (
            <View style={styles.closedOverlay}>
              <Text style={styles.closedText}>Currently Closed</Text>
            </View>
          )}
          {item.offerIds?.length > 0 && (
            <View style={styles.offerBadge}>
              <Text style={styles.offerBadgeText}>🎁 OFFER</Text>
            </View>
          )}
        </View>
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={[styles.name, { color: theme.textPrimary }]} numberOfLines={1}>{item.name}</Text>
            <View style={styles.ratingBadge}>
              <Text style={styles.ratingText}>⭐ {item.rating.toFixed(1)}</Text>
            </View>
          </View>
          <Text style={[styles.cuisine, { color: theme.textSecondary }]} numberOfLines={1}>
            {item.cuisineTypes.join(' • ')}
          </Text>
          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={12} color={theme.textTertiary} />
            <Text style={[styles.metaText, { color: theme.textTertiary }]}>{item.avgDeliveryTime} min</Text>
            <View style={styles.dot} />
            <Text style={[styles.metaText, { color: theme.textTertiary }]}>
              {item.deliveryFee === 0 ? '🚚 Free Delivery' : `₹${item.deliveryFee} delivery`}
            </Text>
            <View style={styles.dot} />
            <Text style={[styles.metaText, { color: theme.textTertiary }]}>
              ₹{item.minOrderAmount} min
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    ),
    [theme, router],
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.surface }]}>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>All Restaurants</Text>
        <TouchableOpacity
          style={[styles.searchBtn, { backgroundColor: theme.backgroundSecondary }]}
          onPress={() => router.push('/(app)/(home)/search')}
        >
          <Ionicons name="search-outline" size={20} color={theme.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Sort Options */}
      <View style={[styles.sortBar, { backgroundColor: theme.surface }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sortScroll}>
          {SORT_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.id}
              style={[
                styles.sortChip,
                {
                  backgroundColor: sortBy === opt.id ? Palette.primary : theme.backgroundTertiary,
                  borderColor: sortBy === opt.id ? Palette.primary : theme.border,
                },
              ]}
              onPress={() => setSortBy(opt.id)}
            >
              <Text style={[styles.sortText, { color: sortBy === opt.id ? '#fff' : theme.textSecondary }]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
          <View style={[styles.sortDivider, { backgroundColor: theme.border }]} />
          {FILTER_OPTIONS.map((f) => (
            <TouchableOpacity
              key={f.id}
              style={[
                styles.sortChip,
                {
                  backgroundColor: activeFilters.includes(f.id) ? Palette.primarySurface : theme.backgroundTertiary,
                  borderColor: activeFilters.includes(f.id) ? Palette.primary : theme.border,
                },
              ]}
              onPress={() => toggleFilter(f.id)}
            >
              <Text style={[styles.sortText, { color: activeFilters.includes(f.id) ? Palette.primary : theme.textSecondary }]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* List */}
      {isLoading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={Palette.primary} size="large" />
        </View>
      ) : (
        // @ts-ignore - TS expects FlashListProps to exactly match React Native types
        <FlashList
          data={restaurants}
          renderItem={renderItem}
          estimatedItemSize={260}
          contentContainerStyle={styles.listContent}
          onEndReached={() => hasNextPage && fetchNextPage()}
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            isFetchingNextPage ? (
              <ActivityIndicator color={Palette.primary} style={styles.footer} />
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🍽️</Text>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No restaurants found</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 28,
    paddingHorizontal: 16,
    paddingBottom: 12,
    ...Shadow.sm,
  },
  headerTitle: { fontSize: 24, fontWeight: '800' },
  searchBtn: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  sortBar: { paddingVertical: 10 },
  sortScroll: { paddingHorizontal: 16, gap: 8 },
  sortChip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    borderWidth: 1.5, flexShrink: 0,
  },
  sortText: { fontSize: 13, fontWeight: '600' },
  sortDivider: { width: 1, height: 28, alignSelf: 'center', marginHorizontal: 4 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: 16 },
  card: { borderRadius: 16, marginBottom: 16, overflow: 'hidden', ...Shadow.md },
  imageWrapper: { position: 'relative' },
  coverImage: { width: '100%', height: 170 },
  closedOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center', alignItems: 'center',
  },
  closedText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  offerBadge: {
    position: 'absolute', top: 10, left: 10,
    backgroundColor: Palette.accentGreen,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
  },
  offerBadgeText: { fontSize: 11, fontWeight: '700', color: '#fff' },
  info: { padding: 14, gap: 6 },
  nameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '700', flex: 1, marginRight: 8 },
  ratingBadge: { backgroundColor: Palette.accentGreen, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  ratingText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  cuisine: { fontSize: 13 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 12 },
  dot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: '#ccc' },
  footer: { paddingVertical: 16 },
  empty: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyEmoji: { fontSize: 48 },
  emptyText: { fontSize: 16 },
});
