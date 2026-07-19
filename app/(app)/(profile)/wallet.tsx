import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList, Platform, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { useAuthStore } from '../../../src/store/authStore';
import { WalletService } from '../../../src/firebase/services/WalletService';
import { Palette } from '../../../src/theme/colors';
import { Shadow } from '../../../src/theme/tokens';
import { Transaction } from '../../../src/types';
import { format } from 'date-fns';

export default function WalletScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { user } = useAuthStore();

  const { data: wallet, isLoading: walletLoading } = useQuery({
    queryKey: ['wallet', user?.id],
    queryFn: () => WalletService.getWallet(user!.uid),
    enabled: !!user,
  });

  const { data: transactions, isLoading: txLoading } = useQuery({
    queryKey: ['transactions', user?.id],
    queryFn: () => WalletService.getTransactions(user!.uid),
    enabled: !!user,
    select: (r) => r.data,
  });

  const TransactionCard = ({ tx }: { tx: Transaction }) => {
    const isCredit = ['credit', 'refund', 'cashback', 'top_up'].includes(tx.type);
    const icon = isCredit ? 'arrow-down' : 'arrow-up';
    const color = isCredit ? Palette.success : Palette.error;
    const bg = isCredit ? Palette.successLight : Palette.errorLight;

    return (
      <View style={[styles.txCard, { backgroundColor: theme.card, borderBottomColor: theme.divider }]}>
        <View style={[styles.txIcon, { backgroundColor: bg }]}>
          <Ionicons name={icon} size={18} color={color} />
        </View>
        <View style={styles.txInfo}>
          <Text style={[styles.txDesc, { color: theme.textPrimary }]}>{tx.description || tx.type.replace('_', ' ').toUpperCase()}</Text>
          <Text style={[styles.txDate, { color: theme.textSecondary }]}>
            {tx.createdAt?.toDate ? format(tx.createdAt.toDate(), 'dd MMM, hh:mm a') : ''}
          </Text>
        </View>
        <Text style={[styles.txAmount, { color }]}>
          {isCredit ? '+' : '-'}₹{tx.amount.toFixed(2)}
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
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>Zomato Wallet</Text>
      </View>

      <FlatList
        data={transactions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.topSection}>
            <LinearGradient
              colors={[Palette.primary, Palette.primaryDark]}
              style={styles.walletCard}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            >
              <View style={styles.walletHeader}>
                <Ionicons name="wallet" size={24} color="#fff" />
                <Text style={styles.walletLabel}>Available Balance</Text>
              </View>
              {walletLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.balance}>₹{(wallet?.balance ?? 0).toFixed(2)}</Text>
              )}
              <View style={styles.walletFooter}>
                <TouchableOpacity style={styles.topUpBtn}>
                  <Text style={styles.topUpText}>+ Top Up</Text>
                </TouchableOpacity>
              </View>
            </LinearGradient>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Recent Transactions</Text>
          </View>
        }
        renderItem={({ item }) => <TransactionCard tx={item} />}
        ListEmptyComponent={
          !txLoading ? (
            <View style={styles.empty}>
              <Ionicons name="receipt-outline" size={48} color={theme.textTertiary} />
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No transactions yet</Text>
            </View>
          ) : (
            <ActivityIndicator color={Palette.primary} />
          )
        }
      />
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
  list: { paddingBottom: 24 },
  topSection: { padding: 16 },
  walletCard: { borderRadius: 16, padding: 24, ...Shadow.md, marginBottom: 24 },
  walletHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  walletLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '600' },
  balance: { color: '#fff', fontSize: 36, fontWeight: '800' },
  walletFooter: { marginTop: 24, flexDirection: 'row', justifyContent: 'flex-end' },
  topUpBtn: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  topUpText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  sectionTitle: { fontSize: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginLeft: 8 },
  txCard: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 0.5 },
  txIcon: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  txInfo: { flex: 1, marginLeft: 12 },
  txDesc: { fontSize: 15, fontWeight: '600' },
  txDate: { fontSize: 12, marginTop: 4 },
  txAmount: { fontSize: 16, fontWeight: '700' },
  empty: { alignItems: 'center', marginTop: 40, gap: 12 },
  emptyText: { fontSize: 15 },
});
