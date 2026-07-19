import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, ActivityIndicator, Alert, TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { useAuthStore } from '../../../src/store/authStore';
import { AddressService } from '../../../src/firebase/services/AddressService';
import { UserService } from '../../../src/firebase/services/UserService';
import { Palette } from '../../../src/theme/colors';
import { Shadow } from '../../../src/theme/tokens';
import { Address } from '../../../src/types';

export default function AddressesScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: addresses, isLoading } = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: () => AddressService.getUserAddresses(user!.uid),
    enabled: !!user,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => AddressService.deleteAddress(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['addresses', user?.id] }),
  });

  const setDefaultMutation = useMutation({
    mutationFn: (id: string) => UserService.setDefaultAddress(user!.uid, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['user', user?.id] });
    },
  });

  const handleDelete = (id: string) => {
    Alert.alert('Delete Address', 'Are you sure you want to delete this address?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(id) },
    ]);
  };

  const AddressCard = ({ address }: { address: Address }) => {
    const isDefault = user?.defaultAddressId === address.id;
    const icon = address.type === 'home' ? 'home' : address.type === 'work' ? 'briefcase' : 'location';

    return (
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: isDefault ? Palette.primary : theme.border }]}>
        <View style={styles.cardHeader}>
          <View style={styles.typeRow}>
            <Ionicons name={icon} size={18} color={theme.textPrimary} />
            <Text style={[styles.typeText, { color: theme.textPrimary }]}>{address.type.toUpperCase()}</Text>
            {isDefault && (
              <View style={styles.defaultBadge}>
                <Text style={styles.defaultText}>DEFAULT</Text>
              </View>
            )}
          </View>
          <View style={styles.actions}>
            {!isDefault && (
              <TouchableOpacity onPress={() => setDefaultMutation.mutate(address.id)} style={styles.actionBtn}>
                <Text style={[styles.actionText, { color: Palette.primary }]}>Set Default</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => handleDelete(address.id)} style={styles.actionBtn}>
              <Ionicons name="trash-outline" size={18} color={Palette.error} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={[styles.addressText, { color: theme.textSecondary }]}>
          {address.addressLine1}, {address.addressLine2 ? address.addressLine2 + ', ' : ''}
          {address.landmark ? 'Near ' + address.landmark + ', ' : ''}
          {address.city}, {address.state} {address.pincode}
        </Text>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.surface }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={theme.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>My Addresses</Text>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Palette.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <TouchableOpacity style={[styles.addBtn, { borderColor: Palette.primary, backgroundColor: Palette.primarySurface }]}>
            <Ionicons name="add" size={20} color={Palette.primary} />
            <Text style={styles.addBtnText}>Add New Address</Text>
          </TouchableOpacity>

          {addresses?.map((addr) => (
            <AddressCard key={addr.id} address={addr} />
          ))}

          {addresses?.length === 0 && (
            <View style={styles.empty}>
              <Ionicons name="location-outline" size={48} color={theme.textTertiary} />
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No saved addresses found</Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 28,
    paddingHorizontal: 16, paddingBottom: 12, ...Shadow.sm,
  },
  backBtn: { marginRight: 16 },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: 16, gap: 16 },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    padding: 14, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', gap: 8,
  },
  addBtnText: { color: Palette.primary, fontWeight: '600', fontSize: 16 },
  card: { padding: 16, borderRadius: 12, borderWidth: 1, gap: 12, ...Shadow.sm },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typeText: { fontWeight: '700', fontSize: 14 },
  defaultBadge: { backgroundColor: Palette.primarySurface, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  defaultText: { color: Palette.primary, fontSize: 10, fontWeight: '800' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  actionBtn: { padding: 4 },
  actionText: { fontSize: 13, fontWeight: '600' },
  addressText: { fontSize: 14, lineHeight: 20 },
  empty: { alignItems: 'center', marginTop: 40, gap: 12 },
  emptyText: { fontSize: 16 },
});
