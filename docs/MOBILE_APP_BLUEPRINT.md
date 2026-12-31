# InvoiceDotCom (IDC) — Complete Feature Inventory & Mobile App Build Guide

## 1. Platform Core & Architecture

* **Auth Flows**: Email/Phone + Password (`/api/auth/login`), OTP (`/api/auth/otp/send`), Password Reset (`/api/auth/reset-password`), Signup (`/api/auth/signup`), Google OAuth (`/api/auth/google`, `/api/auth/google/callback`), Session (`/api/auth/session`), Logout (`/api/auth/logout`).
* **JWT Session**: HS256 JWT via `jose` in `lib/auth.ts` (`invoicedotcom_session` `httpOnly` cookie, 7-day or 12-hour expiry).
* **Tenant Isolation**: Every business is an isolated `BusinessProfile` with `BusinessMember` roles (`OWNER`, `MANAGER`, `STAFF`, `CASHIER`, `WAITER`, `KITCHEN`) and `Branch` support (`/api/business-profiles`, `/api/onboarding`).
* **Vertical Registry**: `features/verticals/registry.ts` routes businesses to either the **Core GST Billing Suite** or **Restaurant POS OS (`RESTAURANT_POS`)**.

---

## 2. Core Business & GST Billing Suite (All Businesses)

| Module | App Route | API Endpoints | Prisma Models |
| :--- | :--- | :--- | :--- |
| **Dashboard** | `/dashboard` | `GET /api/dashboard` | `BusinessProfile`, `Invoice`, `Expense`, `Item` |
| **Invoices & Billing Engine** | `/invoices`, `/invoices/new`, `/invoices/[id]`, `/inv/[token]` | `/api/invoices`, `/api/invoices/[id]`, `/api/templates` | `Invoice`, `InvoiceLineItem`, `InvoiceCustomField`, `InvoiceTemplate`, `Payment` |
| **Inventory & Barcodes** | `/inventory`, `/print/barcode` | `/api/inventory`, `/api/inventory/template`, `/api/items`, `/api/items/bulk`, `/api/items/[id]` | `Item`, `StockMovement` |
| **Parties & Udhaar Ledger** | `/parties`, `/parties/[id]`, `/clients`, `/transactions` | `/api/parties`, `/api/parties/[id]`, `/api/parties/[id]/ledger`, `/api/clients`, `/api/clients/[id]` | `Client`, `PartyTransaction`, `Payment` |
| **Expenses & Input GST** | `/expenses` | `/api/expenses` | `Expense` |
| **GST Reports** | `/reports`, `/reports/gst` | `/api/reports/gst` | `Invoice`, `Expense` |
| **Workspace Settings** | `/settings`, `/settings/profile`, `/settings/branches`, `/settings/payment`, `/settings/team` | `/api/business-profiles` | `BusinessProfile`, `Branch`, `PaymentMethod`, `BusinessMember` |

---

## 3. Restaurant POS Vertical (`features/verticals/restaurant/`)

| Module | App Route | API Endpoints | Prisma Models |
| :--- | :--- | :--- | :--- |
| **Direct Restro Registration** | `/restro-pos/register` | `POST /api/restro-pos/register` | `User`, `BusinessProfile`, `RestaurantSettings`, `TenantSubscription` |
| **Global Multi-Table POS** | `/restaurant/pos` | `/api/restaurant/orders`, `/api/restaurant/orders/table`, `/api/restaurant/orders/[id]` | `RestaurantOrder`, `RestaurantOrderItem`, `RestaurantTable`, `KitchenTicket` |
| **Kitchen Display System (KDS)** | `/restaurant/kds` | `/api/restaurant/kds` | `KitchenTicket`, `RestaurantOrderItem` |
| **Floor & Table Management** | `/restaurant/tables` | `/api/restaurant/tables` | `RestaurantArea`, `RestaurantTable` |
| **Menu & Category Manager** | `/restaurant/menu` | `/api/restaurant/menu`, `/api/restaurant/menu/quick`, `/api/restaurant/menu/import` | `MenuCategory`, `MenuItem` |
| **Guest CRM, Loyalty & Coupons** | `/restaurant/loyalty` | `/api/restaurant/loyalty`, `/api/restaurant/coupons` | `LoyaltyAccount`, `RestaurantCoupon` |
| **Reports & Bank-Style Ledger** | `/restaurant/reports` | `/api/restaurant/reports`, `/api/restaurant/ledger` | `RestaurantOrder`, `Payment`, `RestaurantOrderItem` |
| **Staff & Permissions** | `/restaurant/staff` | `/api/restaurant/staff` | `BusinessMember`, `User` |
| **Outlet, Reviews & NFC Cards** | `/restaurant/outlet`, `/restaurant/reviews`, `/restaurant/growth`, `/tap/[token]` | `/api/restaurant/outlet`, `/api/restaurant/settings`, `/api/restaurant/reviews`, `/api/restaurant/nfc`, `/api/tap/[token]` | `RestaurantSettings`, `CustomerFeedback`, `NfcCard` |

### Key Restaurant POS Capabilities
* **Per-Table DB Persistence**: Pending items (`kotBatchNo: null`) auto-sync per `tableId` to Neon DB and survive tab switches, page refreshes, and multi-device access alongside fired KOT items (`kotBatchNo !== null`).
* **Table Transfer**: Move a running order to any `FREE` table (`PATCH /api/restaurant/orders/table`).
* **Instant Table / Walk-in Billing**: Settle bills with or without customer name/phone.
* **Best-Seller Tagging, Veg/Non-Veg/Egg indicators, Dish Images, 2-inch & 3-inch Thermal Receipt Print, Split Cash/UPI/Card Payments, Auto-Loyalty & Custom Coupons**.

---

## 4. Super Admin, Notifications & Public Pages

* **Super Admin Console** (`/admin`, `/admin/tenants`, `/admin/plans`, `/admin/pos-sales`, `/admin/notifications`): Manage tenants (`/api/admin/tenants/[id]`), plans (`/api/admin/plans`, `/api/admin/plans/[id]`), POS sales (`/api/admin/pos-sales`), broadcast notifications (`/api/admin/notifications`), and IndexNow (`/api/admin/indexnow`).
* **Notifications**: `/api/notifications` (`SystemNotification`, `NotificationRead`).
* **Public & SEO Pages**: `/`, `/login`, `/signup`, `/forgot-password`, `/resources`, `/resources/[slug]`, `/about`, `/privacy-policy`, `/terms`, `/refund-policy`, `/security`.

---

## 5. Guide to Building the Mobile App

### Option A: Capacitor / TWA Wrapper (Fastest Launch)
1. Point Capacitor `server.url` to `https://idc.saveragraphics.com`.
2. Add native plugins for Bluetooth ESC/POS thermal printing (58mm/80mm), camera barcode scanning (`@capacitor-mlkit/barcode-scanning`), and push notifications (`@capacitor/push-notifications`).

### Option B: Full Native App (React Native / Expo or Flutter)
1. **Backend Auth Prep**:
   * Update `getSessionUser()` in `lib/auth.ts` to accept `Authorization: Bearer <jwt>` as a fallback to the `invoicedotcom_session` cookie.
   * Return `token` in `/api/auth/login`, `/api/auth/signup`, and `/api/restro-pos/register` JSON responses for `expo-secure-store` / `flutter_secure_storage`.
   * Support mobile Google Sign-In ID token verification or deep-link callback (`invoicedotcom://auth?token=...`).
2. **Navigation Structure**:
   * `RESTAURANT_POS` tabs: **POS**, **KDS**, **Menu**, **Ledger & Reports**, **More** (Loyalty/Coupons, Staff, Outlet, NFC).
   * General Business tabs: **Home**, **Invoices**, **Parties**, **Inventory**, **More** (Expenses, GST Reports, Branches, Team, Settings).
3. **Hardware & Sharing**:
   * Bluetooth ESC/POS thermal printing (`react-native-bluetooth-escpos-printer` / `blue_thermal_printer`).
   * Camera barcode scanning (`expo-camera` / `mobile_scanner`).
   * NFC card writing (`react-native-nfc-manager` / `nfc_manager`) for `https://idc.saveragraphics.com/tap/<token>`.
   * WhatsApp sharing (`https://wa.me/91<phone>?text=...`) for `/inv/[token]` and Udhaar reminders.
4. **Royal Obsidian & Gold Theme Tokens**:
   * Background: `#fbfaf7` / `#100f23`
   * Primary Accent: `#4f28c9`
   * Gold Accent: `#c99b3b` / `#f3d893`
   * Borders: `#e6e0d4`
