import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  FlatList, Platform, ActivityIndicator, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { RestaurantService } from '../../../src/firebase/services/RestaurantService';
import { FoodService } from '../../../src/firebase/services/FoodService';
import { Palette } from '../../../src/theme/colors';
import { Shadow } from '../../../src/theme/tokens';
import { Restaurant, Food } from '../../../src/types';

const POPULAR_SEARCHES = ['Pizza', 'Biryani', 'Burger', 'Sushi', 'Chinese', 'Pasta', 'Dessert', 'Sandwich'];

type SearchTab = 'restaurants' | 'foods';

export default function SearchScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [activeTab, setActiveTab] = useState<SearchTab>('restaurants');
  const debounceRef = useRef<NodeJS.Timeout>();
  const inputRef = useRef<TextInput>(null);

  const handleQueryChange = (text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedQuery(text), 400);
  };

  const { data: restaurantResults = [], isLoading: restaurantLoading } = useQuery({
    queryKey: ['search', 'restaurants', debouncedQuery],
    queryFn: () => RestaurantService.searchRestaurants(debouncedQuery),
    enabled: debouncedQuery.length >= 2,
  });

  const { data: foodResults = [], isLoading: foodLoading } = useQuery({
    queryKey: ['search', 'foods', debouncedQuery],
    queryFn: () => FoodService.searchFoods(debouncedQuery),
    enabled: debouncedQuery.length >= 2,
  });

  const renderRestaurant = useCallback(({ item }: { item: Restaurant }) => (
    <TouchableOpacity
      style={[styles.resultCard, { backgroundColor: theme.card }]}
      onPress={() => router.push(`/(app)/(restaurants)/${item.id}`)}
      activeOpacity={0.9}
    >
      <Image source={{ uri: item.coverImageURL }} style={styles.resultImage} contentFit="cover" transition={200} />
      <View style={styles.resultInfo}>
        <Text style={[styles.resultName, { color: theme.textPrimary }]} numberOfLines={1}>{item.name}</Text>
        <Text style={[styles.resultMeta, { color: theme.textSecondary }]} numberOfLines={1}>
          {item.cuisineTypes.join(' • ')}
        </Text>
        <View style={styles.resultBadges}>
          <Text style={styles.ratingBadge}>⭐ {item.rating.toFixed(1)}</Text>
          <Text style={[styles.resultMeta, { color: theme.textTertiary }]}>{item.avgDeliveryTime} min</Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.textTertiary} />
    </TouchableOpacity>
  ), [theme, router]);

  const renderFood = useCallback(({ item }: { item: Food }) => (
    <TouchableOpacity
      style={[styles.resultCard, { backgroundColor: theme.card }]}
      onPress={() => router.push(`/(app)/(restaurants)/${item.restaurantId}`)}
      activeOpacity={0.9}
    >
      <Image source={{ uri: item.imageURL }} style={styles.resultImage} contentFit="cover" transition={200} />
      <View style={styles.resultInfo}>
        <View style={styles.resultNameRow}>
          <View style={[styles.vegDot, { backgroundColor: item.isVeg ? Palette.veg : Palette.nonVeg }]} />
          <Text style={[styles.resultName, { color: theme.textPrimary }]} numberOfLines={1}>{item.name}</Text>
        </View>
        <Text style={[styles.resultMeta, { color: theme.textSecondary }]} numberOfLines={1}>{item.description}</Text>
        <Text style={[styles.foodPrice, { color: theme.textPrimary }]}>₹{item.price}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.textTertiary} />
    </TouchableOpacity>
  ), [theme, router]);

  const isLoading = activeTab === 'restaurants' ? restaurantLoading : foodLoading;
  const results = activeTab === 'restaurants' ? restaurantResults : foodResults;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Search Header */}
      <View style={[styles.header, { backgroundColor: theme.surface }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={theme.textPrimary} />
        </TouchableOpacity>
        <View style={[styles.searchContainer, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
          <Ionicons name="search-outline" size={18} color={theme.textTertiary} />
          <TextInput
            ref={inputRef}
            style={[styles.searchInput, { color: theme.textPrimary }]}
            placeholder="Search restaurants, foods..."
            placeholderTextColor={theme.placeholder}
            value={query}
            onChangeText={handleQueryChange}
            autoFocus
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => { setQuery(''); setDebouncedQuery(''); }}>
              <Ionicons name="close-circle" size={18} color={theme.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Tabs */}
      {debouncedQuery.length >= 2 && (
        <View style={[styles.tabs, { backgroundColor: theme.surface }]}>
          {(['restaurants', 'foods'] as SearchTab[]).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.activeTab]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabText, { color: activeTab === tab ? Palette.primary : theme.textSecondary }]}>
                {tab === 'restaurants' ? `🍽️ Restaurants (${restaurantResults.length})` : `🍔 Foods (${foodResults.length})`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Content */}
      {debouncedQuery.length < 2 ? (
        /* Popular Searches */
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Popular Searches</Text>
            <View style={styles.chipsGrid}>
              {POPULAR_SEARCHES.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[styles.chip, { backgroundColor: theme.card, borderColor: theme.border }]}
                  onPress={() => { setQuery(item); setDebouncedQuery(item); }}
                >
                  <Text style={[styles.chipText, { color: theme.textPrimary }]}>{item}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>
      ) : isLoading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={Palette.primary} size="large" />
        </View>
      ) : results.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>🔍</Text>
          <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>No results found</Text>
          <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            Try searching for something else
          </Text>
        </View>
      ) : (
        <FlatList
          data={results as any[]}
          keyExtractor={(item) => item.id}
          renderItem={activeTab === 'restaurants' ? renderRestaurant : renderFood}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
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
  backBtn: { width: 36, height: 36, justifyContent: 'center' },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 10,
  },
  searchInput: { flex: 1, fontSize: 15 },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: '#eee',
  },
  tab: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
  },
  activeTab: { backgroundColor: Palette.primarySurface },
  tabText: { fontSize: 13, fontWeight: '600' },
  section: { paddingHorizontal: 16, paddingTop: 20 },
  sectionTitle: { fontSize: 13, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 12 },
  chipsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1,
  },
  chipText: { fontSize: 14, fontWeight: '500' },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16, gap: 12 },
  resultCard: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 12, gap: 12, ...Shadow.sm,
  },
  resultImage: { width: 64, height: 64, borderRadius: 10 },
  resultInfo: { flex: 1, gap: 4 },
  resultNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  vegDot: { width: 10, height: 10, borderRadius: 5 },
  resultName: { fontSize: 15, fontWeight: '700', flex: 1 },
  resultMeta: { fontSize: 12 },
  resultBadges: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ratingBadge: { fontSize: 12, fontWeight: '600', color: Palette.accentGreen },
  foodPrice: { fontSize: 14, fontWeight: '700' },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, paddingHorizontal: 32 },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { fontSize: 20, fontWeight: '700' },
  emptySubtitle: { fontSize: 14, textAlign: 'center' },
});
