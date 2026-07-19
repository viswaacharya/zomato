import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList, Platform, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { useAuthStore } from '../../../src/store/authStore';
import { NotificationService } from '../../../src/firebase/services/NotificationService';
import { Palette } from '../../../src/theme/colors';
import { Shadow } from '../../../src/theme/tokens';
import { AppNotification } from '../../../src/types';
import { format } from 'date-fns';

export default function NotificationsScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => NotificationService.getUserNotifications(user!.uid),
    enabled: !!user,
    select: (r) => r.data,
  });

  const markAsReadMutation = useMutation({
    mutationFn: (id: string) => NotificationService.markAsRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] }),
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: () => NotificationService.markAllAsRead(user!.uid),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] }),
  });

  const handleNotificationPress = (notif: AppNotification) => {
    if (!notif.isRead) markAsReadMutation.mutate(notif.id);
    
    if (notif.type.startsWith('order_') && notif.targetId) {
      router.push(`/(app)/(orders)/${notif.targetId}`);
    } else if (notif.type === 'wallet_credit' || notif.type === 'wallet_debit') {
      router.push('/(app)/(profile)/wallet');
    }
  };

  const getIconForType = (type: string) => {
    if (type.startsWith('order_')) return { name: 'fast-food', color: Palette.primary, bg: Palette.primarySurface };
    if (type.startsWith('wallet_')) return { name: 'wallet', color: Palette.success, bg: Palette.successLight };
    if (type === 'offer' || type === 'promotional') return { name: 'pricetag', color: Palette.warning, bg: Palette.warningLight };
    return { name: 'notifications', color: Palette.info, bg: Palette.infoLight };
  };

  const NotificationCard = ({ notif }: { notif: AppNotification }) => {
    const iconData = getIconForType(notif.type);
    
    return (
      <TouchableOpacity
        style={[
          styles.notifCard,
          { backgroundColor: notif.isRead ? theme.card : theme.backgroundSecondary, borderBottomColor: theme.divider }
        ]}
        onPress={() => handleNotificationPress(notif)}
        activeOpacity={0.8}
      >
        <View style={styles.notifLeft}>
          {notif.imageURL ? (
            <Image source={{ uri: notif.imageURL }} style={styles.notifImage} contentFit="cover" />
          ) : (
            <View style={[styles.notifIcon, { backgroundColor: iconData.bg }]}>
              <Ionicons name={iconData.name as any} size={20} color={iconData.color} />
            </View>
          )}
        </View>
        <View style={styles.notifInfo}>
          <Text style={[styles.notifTitle, { color: theme.textPrimary }]}>{notif.title}</Text>
          <Text style={[styles.notifBody, { color: theme.textSecondary }]} numberOfLines={2}>{notif.body}</Text>
          <Text style={[styles.notifDate, { color: theme.textTertiary }]}>
            {notif.createdAt?.toDate ? format(notif.createdAt.toDate(), 'dd MMM, hh:mm a') : ''}
          </Text>
        </View>
        {!notif.isRead && <View style={styles.unreadDot} />}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.surface }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={theme.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>Notifications</Text>
        </View>
        {notifications && notifications.some(n => !n.isRead) && (
          <TouchableOpacity onPress={() => markAllAsReadMutation.mutate()}>
            <Text style={styles.markAllText}>Mark all as read</Text>
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Palette.primary} />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => <NotificationCard notif={item} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="notifications-off-outline" size={64} color={theme.textTertiary} />
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No notifications yet</Text>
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
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 56 : 28,
    paddingHorizontal: 16, paddingBottom: 12, ...Shadow.sm,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  backBtn: { marginRight: 16 },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  markAllText: { color: Palette.primary, fontSize: 14, fontWeight: '600' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { paddingBottom: 24 },
  notifCard: { flexDirection: 'row', padding: 16, borderBottomWidth: 0.5, gap: 12 },
  notifLeft: { paddingTop: 2 },
  notifImage: { width: 48, height: 48, borderRadius: 24 },
  notifIcon: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  notifInfo: { flex: 1, gap: 4 },
  notifTitle: { fontSize: 16, fontWeight: '700' },
  notifBody: { fontSize: 14, lineHeight: 20 },
  notifDate: { fontSize: 12, marginTop: 4 },
  unreadDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Palette.primary, alignSelf: 'center' },
  empty: { alignItems: 'center', marginTop: 80, gap: 16 },
  emptyText: { fontSize: 16 },
});
