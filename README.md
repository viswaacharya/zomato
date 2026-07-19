# 🍕 ZomatoClone — Production-Ready Food Delivery App

A complete, production-grade food delivery application built with React Native, Expo, Firebase, Stripe, and Google Maps. Feature parity with Zomato/Swiggy.

## ✨ Features

### Customer App
- 🔐 **Multi-Auth**: Email/Password, Google, Phone OTP, Apple Sign-In (iOS)
- 🏠 **Home**: Personalized feed, banner carousel, categories, trending restaurants
- 🍽️ **Restaurants**: Infinite scroll, filters, search, detailed menus with categories
- 🛒 **Cart**: Cross-device sync via Firestore, customizations, cooking instructions
- 💳 **Checkout**: Address selection, payment methods (COD, Card, UPI, Wallet)
- 📦 **Orders**: Real-time status tracking, timeline, cancellation
- 🔔 **Notifications**: Push notifications via FCM
- 👤 **Profile**: Edit profile, addresses, wallet, coupons, support
- 🌙 **Dark Mode**: Full dark/light theme with system preference support

### Admin Panel
- 📊 Dashboard with key metrics
- 🏪 Restaurant management (verify, suspend)
- 🎟️ Coupon & banner management
- 👥 User management
- 📋 Orders monitoring

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Framework | React Native + Expo SDK 56 |
| Language | TypeScript (Strict) |
| Router | Expo Router v3 |
| State | Zustand |
| Server State | TanStack Query v5 |
| Forms | React Hook Form + Zod |
| Animations | Reanimated 3 + Lottie |
| Lists | FlashList |
| Backend | Firebase (Auth, Firestore, Storage, FCM, Functions) |
| Maps | Google Maps |
| Payments | Stripe |
| Build | Expo EAS |

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- Expo CLI: `npm install -g expo-cli eas-cli`
- Firebase project
- Android Studio / Xcode (for native builds)

### 1. Clone and Install

```bash
git clone <your-repo>
cd zomato-clone
npm install
```

### 2. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Download `google-services.json` (Android) → place in project root
3. Download `GoogleService-Info.plist` (iOS) → place in project root
4. Enable Authentication providers: Email/Password, Google, Phone, Apple
5. Create Firestore database in production mode
6. Deploy Firestore rules: `firebase deploy --only firestore:rules`
7. Deploy Cloud Functions: `cd functions && npm install && firebase deploy --only functions`

### 3. Google Maps Setup

1. Get API key from [Google Cloud Console](https://console.cloud.google.com)
2. Enable: Maps SDK Android, Maps SDK iOS, Places API, Geocoding API
3. Add to `app.json` under `plugins.react-native-maps`

### 4. Stripe Setup

1. Get publishable key from [Stripe Dashboard](https://dashboard.stripe.com)
2. Add to `app.json` extra: `stripePublishableKey`
3. Set secret key in Cloud Functions environment

### 5. Environment Variables

Create `.env` file:
```env
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=AIza...
```

### 6. Run Development

```bash
# Start Metro
npm start

# Run on Android (with physical device or emulator)
npm run android

# Run on iOS (macOS only)
npm run ios
```

## 📁 Project Structure

```
zomato-clone/
├── app/                      # Expo Router file-based routing
│   ├── _layout.tsx           # Root layout (providers + auth)
│   ├── (auth)/               # Auth screens
│   │   ├── splash.tsx
│   │   ├── onboarding.tsx
│   │   ├── login.tsx
│   │   ├── signup.tsx
│   │   ├── otp.tsx
│   │   └── forgot-password.tsx
│   ├── (app)/                # Main app (authenticated)
│   │   ├── _layout.tsx       # Tab navigator
│   │   ├── (home)/
│   │   ├── (restaurants)/
│   │   │   └── [id]/         # Dynamic restaurant detail
│   │   ├── (cart)/
│   │   ├── (orders)/
│   │   │   ├── index.tsx     # Order history
│   │   │   ├── [id].tsx      # Order tracking
│   │   │   └── checkout.tsx
│   │   └── (profile)/
│   └── (admin)/              # Admin panel (role-guarded)
├── src/
│   ├── types/                # All TypeScript interfaces
│   ├── theme/                # Colors, tokens, ThemeProvider
│   ├── store/                # Zustand stores
│   ├── firebase/
│   │   ├── config.ts         # Firebase init
│   │   ├── auth.ts           # Auth service
│   │   └── services/         # Per-collection services
│   │       ├── UserService.ts
│   │       ├── RestaurantService.ts
│   │       ├── FoodService.ts
│   │       ├── CartService.ts
│   │       ├── OrderService.ts
│   │       ├── AddressService.ts
│   │       ├── NotificationService.ts
│   │       ├── CouponService.ts
│   │       ├── ReviewService.ts
│   │       ├── WalletService.ts
│   │       ├── BannerService.ts
│   │       └── RestaurantCategoryService.ts
│   └── hooks/                # Custom React hooks
├── functions/
│   └── src/index.ts          # Cloud Functions v2
├── firestore.rules            # Security rules
├── firestore.indexes.json     # Firestore indexes
├── app.json                   # Expo config
├── eas.json                   # EAS Build config
└── tsconfig.json              # TypeScript config
```

## 🗄️ Firestore Collections

| Collection | Description |
|---|---|
| `users` | User profiles, roles, FCM tokens |
| `restaurants` | Restaurant data, hours, ratings |
| `foods` | Menu items with customizations |
| `food_categories` | Menu sections per restaurant |
| `restaurant_categories` | Cuisine types |
| `cart` | Per-user cart (synced in real-time) |
| `addresses` | User delivery addresses |
| `orders` | All orders with status history |
| `reviews` | User reviews with ratings |
| `notifications` | In-app notifications |
| `coupons` | Discount codes with validation rules |
| `coupon_usage` | Per-user coupon usage tracking |
| `banners` | Home page promotional banners |
| `wallet` | User wallet balances |
| `transactions` | Wallet transaction history |
| `delivery_agents` | Delivery partner profiles |
| `support` | Customer support tickets |
| `chat` | Support chat messages |
| `favorites` | User favorites |
| `settings` | App configuration |
| `payments` | Payment records |

## ☁️ Cloud Functions

| Function | Trigger | Description |
|---|---|---|
| `onOrderCreated` | Firestore | Notify customer + restaurant on new order |
| `onOrderStatusUpdated` | Firestore | Push notification on status change |
| `validateCoupon` | HTTP Callable | Server-side coupon validation |
| `processWalletTransaction` | HTTP Callable | Atomic wallet credit/debit |
| `onUserDeleted` | Auth | Cleanup user data on account deletion |
| `onReviewCreated` | Firestore | Recalculate restaurant rating |
| `sendPromotionalNotification` | HTTP Callable | Admin batch push notification |

## 🔒 Security

- Firestore rules enforce role-based access (admin/restaurant/delivery/customer)
- Cloud Functions use App Check enforcement
- Wallet transactions are atomic (Firestore transactions)
- Coupon validation is server-side only
- All user data is isolated by userId

## 📱 Building for Production

### Android
```bash
eas build --platform android --profile production
```

### iOS
```bash
eas build --platform ios --profile production
```

### Submit to Stores
```bash
eas submit --platform android
eas submit --platform ios
```

## 🧪 Testing

```bash
# Unit tests
npm test

# With Firebase Emulator
firebase emulators:start
npm run test:emulator
```

## 🔧 Required API Keys

Before running in production, replace these placeholders:

1. **Firebase** — `google-services.json` + `GoogleService-Info.plist`
2. **Google Maps** — Android + iOS API keys in `app.json`
3. **Stripe** — Publishable key in `.env`, secret key in Firebase Functions config
4. **Google Sign-In** — Web Client ID in `src/firebase/auth.ts`
5. **Apple Sign-In** — Apple Developer team ID + bundle ID

## 📄 License

MIT License — Built for production deployment.
