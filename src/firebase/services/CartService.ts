import firestore from '@react-native-firebase/firestore';
import { Cart, CartItem } from '../../types';

const COLLECTION = 'cart';

export const CartService = {
  // ── Get Cart ─────────────────────────────────────────────────────────────────
  getCart: async (userId: string): Promise<Cart | null> => {
    const doc = await firestore().collection(COLLECTION).doc(userId).get();
    if (!doc.exists()) return null;
    return doc.data() as Cart;
  },

  // ── Subscribe to Cart (Real-time) ─────────────────────────────────────────────
  subscribeToCart: (
    userId: string,
    callback: (cart: Cart | null) => void,
  ): (() => void) => {
    return firestore()
      .collection(COLLECTION)
      .doc(userId)
      .onSnapshot((doc) => {
        if (doc.exists()) {
          callback(doc.data() as Cart);
        } else {
          callback(null);
        }
      });
  },

  // ── Add Item ──────────────────────────────────────────────────────────────────
  addItem: async (userId: string, item: CartItem, restaurantId: string, restaurantName: string): Promise<void> => {
    const cartRef = firestore().collection(COLLECTION).doc(userId);
    const cartDoc = await cartRef.get();

    if (!cartDoc.exists()) {
      // Create new cart
      await cartRef.set({
        userId,
        restaurantId,
        restaurantName,
        items: [item],
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
      return;
    }

    const cart = cartDoc.data() as Cart;

    // Check if switching restaurants
    if (cart.restaurantId && cart.restaurantId !== restaurantId) {
      throw new Error('DIFFERENT_RESTAURANT');
    }

    const existingItemIndex = cart.items.findIndex((i) => i.id === item.id);
    let updatedItems: CartItem[];

    if (existingItemIndex >= 0) {
      updatedItems = cart.items.map((i, idx) =>
        idx === existingItemIndex
          ? { ...i, quantity: i.quantity + item.quantity, totalPrice: (i.quantity + item.quantity) * i.price }
          : i,
      );
    } else {
      updatedItems = [...cart.items, item];
    }

    await cartRef.update({
      restaurantId,
      restaurantName,
      items: updatedItems,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  // ── Remove Item ───────────────────────────────────────────────────────────────
  removeItem: async (userId: string, itemId: string): Promise<void> => {
    const cartRef = firestore().collection(COLLECTION).doc(userId);
    const cartDoc = await cartRef.get();
    if (!cartDoc.exists()) return;

    const cart = cartDoc.data() as Cart;
    const updatedItems = cart.items.filter((i) => i.id !== itemId);

    if (updatedItems.length === 0) {
      await cartRef.delete();
    } else {
      await cartRef.update({
        items: updatedItems,
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
    }
  },

  // ── Update Item Quantity ──────────────────────────────────────────────────────
  updateQuantity: async (
    userId: string,
    itemId: string,
    quantity: number,
  ): Promise<void> => {
    const cartRef = firestore().collection(COLLECTION).doc(userId);
    const cartDoc = await cartRef.get();
    if (!cartDoc.exists()) return;

    const cart = cartDoc.data() as Cart;

    if (quantity <= 0) {
      await CartService.removeItem(userId, itemId);
      return;
    }

    const updatedItems = cart.items.map((i) =>
      i.id === itemId
        ? { ...i, quantity, totalPrice: quantity * i.price }
        : i,
    );

    await cartRef.update({
      items: updatedItems,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  // ── Update Item Instructions ──────────────────────────────────────────────────
  updateInstructions: async (
    userId: string,
    itemId: string,
    instructions: string,
  ): Promise<void> => {
    const cartRef = firestore().collection(COLLECTION).doc(userId);
    const cartDoc = await cartRef.get();
    if (!cartDoc.exists()) return;

    const cart = cartDoc.data() as Cart;
    const updatedItems = cart.items.map((i) =>
      i.id === itemId ? { ...i, instructions } : i,
    );

    await cartRef.update({
      items: updatedItems,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  // ── Clear Cart ────────────────────────────────────────────────────────────────
  clearCart: async (userId: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(userId).delete();
  },

  // ── Replace Cart (for reorder) ────────────────────────────────────────────────
  replaceCart: async (
    userId: string,
    restaurantId: string,
    restaurantName: string,
    items: CartItem[],
  ): Promise<void> => {
    await firestore().collection(COLLECTION).doc(userId).set({
      userId,
      restaurantId,
      restaurantName,
      items,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },
};
