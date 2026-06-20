import { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';

// ─────────────────────────────────────────────────────────────────────────────
// COMMON TYPES
// ─────────────────────────────────────────────────────────────────────────────

export type Timestamp = FirebaseFirestoreTypes.Timestamp;
export type GeoPoint = FirebaseFirestoreTypes.GeoPoint;
export type DocumentReference = FirebaseFirestoreTypes.DocumentReference;

export interface PaginatedResult<T> {
  data: T[];
  lastDoc: FirebaseFirestoreTypes.QueryDocumentSnapshot | null;
  hasMore: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// USER TYPES
// ─────────────────────────────────────────────────────────────────────────────

export type UserRole = 'customer' | 'restaurant' | 'delivery' | 'admin';

export interface User {
  id: string;
  email: string;
  phone: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  fcmTokens: string[];
  defaultAddressId: string;
  walletBalance: number;
  loyaltyPoints: number;
  referralCode: string;
  isVerified: boolean;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// ADDRESS TYPES
// ─────────────────────────────────────────────────────────────────────────────

export type AddressType = 'home' | 'work' | 'other';

export interface Address {
  id: string;
  userId: string;
  type: AddressType;
  label: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
  createdAt: Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// RESTAURANT TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface OperatingHours {
  monday: { open: string; close: string; isOpen: boolean };
  tuesday: { open: string; close: string; isOpen: boolean };
  wednesday: { open: string; close: string; isOpen: boolean };
  thursday: { open: string; close: string; isOpen: boolean };
  friday: { open: string; close: string; isOpen: boolean };
  saturday: { open: string; close: string; isOpen: boolean };
  sunday: { open: string; close: string; isOpen: boolean };
}

export interface BankDetails {
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  bankName: string;
}

export interface Restaurant {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  cuisineTypes: string[];
  categoryIds: string[];
  logoURL: string;
  coverImageURL: string;
  images: string[];
  address: Omit<Address, 'id' | 'userId' | 'isDefault' | 'createdAt'>;
  latitude: number;
  longitude: number;
  phone: string;
  email: string;
  isOpen: boolean;
  isActive: boolean;
  isVerified: boolean;
  rating: number;
  totalRatings: number;
  totalOrders: number;
  minOrderAmount: number;
  avgDeliveryTime: number;
  deliveryRadius: number;
  deliveryFee: number;
  tags: string[];
  offerIds: string[];
  operatingHours: OperatingHours;
  bankDetails: BankDetails;
  distance?: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface RestaurantCategory {
  id: string;
  name: string;
  imageURL: string;
  description: string;
  order: number;
  isActive: boolean;
  createdAt: Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// FOOD TYPES
// ─────────────────────────────────────────────────────────────────────────────

export type SpiceLevel = 'none' | 'mild' | 'medium' | 'hot' | 'extra_hot';

export interface CustomizationOption {
  id: string;
  name: string;
  price: number;
  isDefault: boolean;
}

export interface Customization {
  id: string;
  name: string;
  type: 'radio' | 'checkbox';
  required: boolean;
  minSelect: number;
  maxSelect: number;
  options: CustomizationOption[];
}

export interface NutritionInfo {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface Food {
  id: string;
  restaurantId: string;
  categoryId: string;
  name: string;
  description: string;
  imageURL: string;
  price: number;
  originalPrice: number;
  isVeg: boolean;
  isVegan: boolean;
  isGlutenFree: boolean;
  spiceLevel: SpiceLevel;
  isAvailable: boolean;
  isFeatured: boolean;
  isBestseller: boolean;
  rating: number;
  totalRatings: number;
  customizations: Customization[];
  nutritionInfo: NutritionInfo;
  preparationTime: number;
  tags: string[];
  allergens: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface FoodCategory {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  imageURL: string;
  order: number;
  isActive: boolean;
  createdAt: Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// CART TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface SelectedCustomization {
  customizationId: string;
  customizationName: string;
  optionId: string;
  optionName: string;
  price: number;
}

export interface CartItem {
  id: string;
  foodId: string;
  foodName: string;
  foodImageURL: string;
  restaurantId: string;
  restaurantName: string;
  price: number;
  originalPrice: number;
  quantity: number;
  selectedCustomizations: SelectedCustomization[];
  instructions: string;
  totalPrice: number;
  isVeg: boolean;
}

export interface Cart {
  userId: string;
  restaurantId: string;
  restaurantName: string;
  items: CartItem[];
  updatedAt: Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// ORDER TYPES
// ─────────────────────────────────────────────────────────────────────────────

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'picked_up'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export type PaymentMethod = 'cod' | 'card' | 'upi' | 'wallet';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface OrderItem {
  foodId: string;
  foodName: string;
  foodImageURL: string;
  price: number;
  quantity: number;
  selectedCustomizations: SelectedCustomization[];
  instructions: string;
  totalPrice: number;
  isVeg: boolean;
}

export interface StatusHistory {
  status: OrderStatus;
  timestamp: Timestamp;
  note: string;
}

export interface OrderRating {
  restaurantRating: number;
  foodRating: number;
  deliveryRating: number;
  review: string;
  reviewImages: string[];
  isRated: boolean;
}

export interface Order {
  id: string;
  userId: string;
  restaurantId: string;
  restaurantName: string;
  restaurantLogoURL: string;
  deliveryAgentId: string;
  items: OrderItem[];
  status: OrderStatus;
  statusHistory: StatusHistory[];
  address: Omit<Address, 'id' | 'userId' | 'isDefault' | 'createdAt'>;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  stripePaymentIntentId: string;
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  tax: number;
  discount: number;
  couponCode: string;
  couponDiscount: number;
  walletUsed: number;
  grandTotal: number;
  estimatedDeliveryTime: Timestamp;
  actualDeliveryTime: Timestamp | null;
  instructions: string;
  rating: OrderRating;
  invoiceURL: string;
  cancellationReason: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// REVIEW TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface Review {
  id: string;
  userId: string;
  userName: string;
  userPhotoURL: string;
  orderId: string;
  restaurantId: string;
  restaurantRating: number;
  foodRating: number;
  deliveryRating: number;
  overallRating: number;
  review: string;
  images: string[];
  likes: number;
  isVerified: boolean;
  createdAt: Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// OFFER / COUPON TYPES
// ─────────────────────────────────────────────────────────────────────────────

export type CouponType = 'percentage' | 'flat' | 'free_delivery' | 'buy_x_get_y';

export interface Coupon {
  id: string;
  code: string;
  title: string;
  description: string;
  type: CouponType;
  discountValue: number;
  maxDiscount: number;
  minOrderAmount: number;
  usageLimit: number;
  usageCount: number;
  perUserLimit: number;
  applicableRestaurantIds: string[];
  applicableFoodIds: string[];
  isActive: boolean;
  expiryDate: Timestamp;
  createdAt: Timestamp;
}

export interface Offer {
  id: string;
  restaurantId: string;
  title: string;
  description: string;
  imageURL: string;
  couponCode: string;
  discountValue: number;
  minOrderAmount: number;
  isActive: boolean;
  expiryDate: Timestamp;
  createdAt: Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// BANNER TYPES
// ─────────────────────────────────────────────────────────────────────────────

export type BannerType = 'restaurant' | 'food' | 'category' | 'external' | 'offer';

export interface Banner {
  id: string;
  title: string;
  imageURL: string;
  type: BannerType;
  targetId: string;
  targetURL: string;
  order: number;
  isActive: boolean;
  startDate: Timestamp;
  endDate: Timestamp;
  createdAt: Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// NOTIFICATION TYPES
// ─────────────────────────────────────────────────────────────────────────────

export type NotificationType =
  | 'order_confirmed'
  | 'order_preparing'
  | 'order_picked_up'
  | 'order_delivered'
  | 'order_cancelled'
  | 'offer'
  | 'promotional'
  | 'system'
  | 'wallet_credit'
  | 'wallet_debit';

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: NotificationType;
  targetId: string;
  imageURL: string;
  isRead: boolean;
  data: Record<string, string>;
  createdAt: Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// DELIVERY AGENT TYPES
// ─────────────────────────────────────────────────────────────────────────────

export type AgentStatus = 'online' | 'offline' | 'on_delivery';

export interface DeliveryAgent {
  id: string;
  userId: string;
  name: string;
  phone: string;
  photoURL: string;
  vehicleType: 'bike' | 'scooter' | 'bicycle';
  vehicleNumber: string;
  rating: number;
  totalDeliveries: number;
  status: AgentStatus;
  currentOrderId: string;
  latitude: number;
  longitude: number;
  isVerified: boolean;
  isActive: boolean;
  earnings: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// WALLET / TRANSACTION TYPES
// ─────────────────────────────────────────────────────────────────────────────

export type TransactionType =
  | 'credit'
  | 'debit'
  | 'refund'
  | 'cashback'
  | 'top_up'
  | 'order_payment';

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  description: string;
  orderId: string;
  balance: number;
  status: 'success' | 'pending' | 'failed';
  createdAt: Timestamp;
}

export interface Wallet {
  userId: string;
  balance: number;
  totalCredited: number;
  totalDebited: number;
  updatedAt: Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// SUPPORT / CHAT TYPES
// ─────────────────────────────────────────────────────────────────────────────

export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketCategory = 'order' | 'payment' | 'account' | 'technical' | 'other';

export interface SupportTicket {
  id: string;
  userId: string;
  orderId: string;
  category: TicketCategory;
  subject: string;
  description: string;
  status: TicketStatus;
  assignedTo: string;
  priority: 'low' | 'medium' | 'high';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ChatMessage {
  id: string;
  ticketId: string;
  senderId: string;
  senderName: string;
  senderRole: 'customer' | 'support';
  message: string;
  imageURL: string;
  isRead: boolean;
  createdAt: Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// APP SETTINGS TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface AppSettings {
  taxRate: number;
  platformFee: number;
  deliveryFeePerKm: number;
  minDeliveryFee: number;
  maxDeliveryFee: number;
  freeDeliveryAbove: number;
  supportPhone: string;
  supportEmail: string;
  maintenanceMode: boolean;
  updatedAt: Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// FAVORITE TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface Favorite {
  id: string;
  userId: string;
  type: 'restaurant' | 'food';
  targetId: string;
  createdAt: Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// NAVIGATION TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface LocationData {
  latitude: number;
  longitude: number;
  address: string;
  city: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// API RESPONSE TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
  error?: string;
}

export interface FirestoreError {
  code: string;
  message: string;
}
