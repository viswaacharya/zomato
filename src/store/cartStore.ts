import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Cart, CartItem } from '../types';
import { CartService } from '../firebase/services/CartService';
import { v4 as uuidv4 } from 'uuid';

interface CartState {
  cart: Cart | null;
  isLoading: boolean;
  isDifferentRestaurantError: boolean;

  // Getters
  itemCount: () => number;
  subtotal: () => number;
  getItemQuantity: (foodId: string) => number;

  // Actions
  setCart: (cart: Cart | null) => void;
  addItem: (
    userId: string,
    item: Omit<CartItem, 'id' | 'totalPrice'>,
    restaurantId: string,
    restaurantName: string,
  ) => Promise<void>;
  removeItem: (userId: string, itemId: string) => Promise<void>;
  updateQuantity: (userId: string, itemId: string, quantity: number) => Promise<void>;
  updateInstructions: (userId: string, itemId: string, instructions: string) => Promise<void>;
  clearCart: (userId: string) => Promise<void>;
  setDifferentRestaurantError: (val: boolean) => void;
  replaceCart: (
    userId: string,
    restaurantId: string,
    restaurantName: string,
    items: CartItem[],
  ) => Promise<void>;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      cart: null,
      isLoading: false,
      isDifferentRestaurantError: false,

      itemCount: () => {
        const { cart } = get();
        if (!cart) return 0;
        return cart.items.reduce((acc, item) => acc + item.quantity, 0);
      },

      subtotal: () => {
        const { cart } = get();
        if (!cart) return 0;
        return cart.items.reduce((acc, item) => acc + item.totalPrice, 0);
      },

      getItemQuantity: (foodId: string) => {
        const { cart } = get();
        if (!cart) return 0;
        const items = cart.items.filter((i) => i.foodId === foodId);
        return items.reduce((acc, i) => acc + i.quantity, 0);
      },

      setCart: (cart) => set({ cart }),

      addItem: async (userId, itemData, restaurantId, restaurantName) => {
        set({ isLoading: true });
        try {
          const cartItem: CartItem = {
            ...itemData,
            id: uuidv4(),
            totalPrice: itemData.price * itemData.quantity,
          };
          await CartService.addItem(userId, cartItem, restaurantId, restaurantName);
          set({ isDifferentRestaurantError: false });
        } catch (error: unknown) {
          if (error instanceof Error && error.message === 'DIFFERENT_RESTAURANT') {
            set({ isDifferentRestaurantError: true });
          }
          throw error;
        } finally {
          set({ isLoading: false });
        }
      },

      removeItem: async (userId, itemId) => {
        set({ isLoading: true });
        try {
          await CartService.removeItem(userId, itemId);
        } finally {
          set({ isLoading: false });
        }
      },

      updateQuantity: async (userId, itemId, quantity) => {
        set({ isLoading: true });
        try {
          await CartService.updateQuantity(userId, itemId, quantity);
        } finally {
          set({ isLoading: false });
        }
      },

      updateInstructions: async (userId, itemId, instructions) => {
        await CartService.updateInstructions(userId, itemId, instructions);
      },

      clearCart: async (userId) => {
        set({ isLoading: true });
        try {
          await CartService.clearCart(userId);
          set({ cart: null });
        } finally {
          set({ isLoading: false });
        }
      },

      setDifferentRestaurantError: (val) => set({ isDifferentRestaurantError: val }),

      replaceCart: async (userId, restaurantId, restaurantName, items) => {
        set({ isLoading: true });
        try {
          await CartService.replaceCart(userId, restaurantId, restaurantName, items);
        } finally {
          set({ isLoading: false });
        }
      },
    }),
    {
      name: 'cart-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ cart: state.cart }),
    },
  ),
);
