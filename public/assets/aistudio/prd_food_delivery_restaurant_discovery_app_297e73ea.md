# Product Requirements Document (PRD): Food Delivery & Restaurant Discovery App

| Field | Details |
| :--- | :--- |
| **Product Name** | BiteDash *(Working Title — Zomato-like Platform)* |
| **Document Version** | 1.0 |
| **Date** | December 29, 2026 |
| **Status** | Draft |
| **Target Platforms** | iOS, Android (Consumer & Delivery), Web/Tablet (Restaurant & Admin) |

---

## 1. Executive Summary

### 1.1 Vision & Objective
To build a hyperlocal food delivery and dining-out discovery platform that connects hungry consumers with local restaurants and a reliable fleet of delivery partners. The platform aims to provide seamless food ordering, real-time tracking, transparent reviews, and table reservations.

### 1.2 Value Proposition
* **For Customers:** Fast, reliable food delivery, curated restaurant discovery, transparent pricing, and exclusive dining discounts.
* **For Restaurants:** Increased order volume, digital storefront, access to a logistics network, and data-driven customer insights.
* **For Delivery Partners:** Flexible working hours, transparent earnings, instant payouts, and optimized routing.

---

## 2. Target Personas

1. **The Busy Professional (Customer):** Orders lunch/dinner 3–5 times a week. Values speed, accurate ETAs, saved addresses, and 1-click reorders.
2. **The Weekend Explorer (Customer):** Looks for new dining spots, reads reviews, checks photos/menus, and books tables with discounts.
3. **The Restaurant Owner / Manager (Merchant):** Needs a reliable system to manage incoming orders, update out-of-stock items quickly, and track daily payouts.
4. **The Gig Worker (Delivery Partner):** Needs an intuitive, battery-efficient app with clear navigation, fair pay per kilometer, and quick support.
5. **The Operations Admin (Internal):** Monitors live deliveries, resolves escalations, manages commissions, and approves new merchant onboardings.

---

## 3. Functional Requirements

### 3.1 Customer App (iOS & Android)

#### A. Onboarding & Profile
* **Authentication:** Mobile number with OTP (primary), Google/Apple Sign-In.
* **Location Detection:** Auto-detect GPS location with manual pin-drop and saved addresses (Home, Work, Other).
* **Profile Management:** Order history, favorite restaurants, saved payment methods, and dietary preferences (Veg-only mode toggle).

#### B. Discovery & Search
* **Home Feed:** Personalized carousels ("Order Again," "Top Rated Near You," "Fast Delivery," "Offers"), cuisine categories, and promotional banners.
* **Search:** Universal search for dishes, restaurants, and cuisines with auto-complete and recent searches.
* **Filters & Sorting:** Sort by relevance, rating, delivery time, cost (low-to-high, high-to-low). Filter by Pure Veg, Rating 4.0+, Great Offers, and Cuisines.

#### C. Restaurant & Menu Page
* **Header:** Restaurant name, cuisines, rating, review count, estimated delivery time, distance, and FSSAI/hygiene badges.
* **Menu:** Categorized items (Recommended, Starters, Mains, Beverages) with Veg/Non-Veg indicators, descriptions, prices, and high-res photos.
* **Customizations:** Add-ons (extra cheese, dips), portion sizes (Half/Full), and cooking instructions.

#### D. Cart, Checkout & Payments
* **Cart:** Itemized list, quantity adjustments, upsell suggestions (drinks/desserts), promo code application, and delivery instructions (e.g., "Leave at door").
* **Pricing Breakdown:** Item total, delivery fee, platform fee, taxes (GST), restaurant packaging charges, and delivery partner tip.
* **Payments:** UPI (GPay, PhonePe, Paytm), Credit/Debit Cards, Net Banking, Wallets, and Cash on Delivery (COD).

#### E. Order Tracking & Post-Order
* **Live Tracking:** Real-time status updates (Order Confirmed $\rightarrow$ Preparing $\rightarrow$ Picked Up $\rightarrow$ Out for Delivery $\rightarrow$ Delivered) with live GPS map of the delivery partner.
* **Communication:** Masked phone calling and in-app chat with the delivery partner and customer support.
* **Ratings & Reviews:** Post-delivery 5-star rating for both food quality and delivery experience, with optional photo uploads and text reviews.

#### F. Dining Out & Loyalty (Phase 2)
* **Table Booking:** Reserve tables for specific dates/times/party sizes.
* **Bill Payment:** Pay restaurant bills via the app to unlock instant discounts.
* **Subscription Program (e.g., BiteDash Gold):** Free delivery above a minimum order value, extra dining discounts, and priority support.

---

### 3.2 Restaurant Partner App / Web Portal

* **Onboarding & KYC:** Digital submission of FSSAI license, GSTIN, PAN, bank details, and menu upload.
* **Order Management:** Real-time audio/visual alerts for new orders; ability to Accept, Reject (with reason), set preparation time, and mark "Ready for Pickup."
* **Menu & Inventory Control:** Toggle individual items or entire restaurant availability (Online/Offline) in real time; update prices and add-ons.
* **Analytics & Payouts:** Daily/weekly sales dashboards, top-selling items, customer ratings breakdown, and automated weekly settlement reports.
* **Marketing Tools:** Create custom discount coupons (e.g., "20% off above ₹299") and run sponsored listing ads.

---

### 3.3 Delivery Partner App (Android/iOS)

* **Onboarding:** Document upload (Driving License, Vehicle RC, Aadhaar/ID, Bank Account) and background verification.
* **Duty Toggle:** Go Online/Offline anytime; shift booking for guaranteed minimum earnings.
* **Order Dispatch:** Receive order requests with pickup/drop locations, estimated distance, and guaranteed payout. Accept/Decline within a 30-second timer.
* **Navigation & Proof of Delivery:** Turn-by-turn navigation (Google Maps integration), pickup verification code, and photo/OTP proof of delivery.
* **Earnings & Incentives:** Live tracker of daily earnings, surge bonuses, tips, and instant bank withdrawal.
* **Safety:** In-app SOS button, accident insurance details, and 24/7 rider support chat.

---

### 3.4 Admin & Operations Dashboard (Web)

* **Live Ops Map:** Real-time view of active orders, delayed deliveries, and rider density across city zones.
* **User & Merchant Management:** Approve/suspend restaurants and delivery partners; manage user accounts.
* **Pricing & Commission Engine:** Configure base delivery fees, surge pricing rules (rain/peak hours), and restaurant commission tiers.
* **Support & Dispute Resolution:** Ticketing system for missing items, refunds, and cancellations.

---

## 4. Core User Flow (Food Ordering Happy Path)

1. User opens app $\rightarrow$ GPS confirms delivery address.
2. User searches for "Biryani" or taps a restaurant from the home feed.
3. User adds items to cart, selects customizations, and applies a promo code.
4. User selects UPI payment and completes checkout.
5. **System** sends order to Restaurant Partner $\rightarrow$ Restaurant accepts and starts cooking.
6. **System** dispatches nearest available Delivery Partner $\rightarrow$ Rider accepts and heads to restaurant.
7. Rider picks up order $\rightarrow$ User tracks rider live on map.
8. Rider delivers order $\rightarrow$ Marks delivered $\rightarrow$ User receives prompt to rate food and delivery.

---

## 5. Non-Functional Requirements (NFRs)

* **Performance:** App launch time $< 2$ seconds; API response time $< 300\text{ ms}$ (p95); live location updates every 5–10 seconds.
* **Scalability:** Must handle 5x–10x traffic spikes during peak hours (12:30 PM–2:30 PM, 7:30 PM–10:30 PM) and major events (New Year's Eve, cricket finals).
* **Availability:** $99.95\%$ uptime for core ordering and dispatch services.
* **Security & Privacy:** End-to-end TLS encryption, PCI-DSS compliance for payments, masked phone numbers for all calls, and strict RBAC for admin tools.
* **Offline Resilience:** Delivery partner app should gracefully handle low-network zones and sync status updates once reconnected.

---

## 6. High-Level Tech Stack (Recommended)

| Layer | Technology Options |
| :--- | :--- |
| **Mobile Apps** | Flutter or React Native (cross-platform) / Native Swift & Kotlin for high-performance tracking |
| **Web Portals** | React.js / Next.js with TypeScript |
| **Backend Services** | Microservices architecture (Node.js, Go, or Java/Spring Boot) |
| **Databases** | PostgreSQL (transactional data), MongoDB (menus/catalogs), Redis (caching, geo-spatial indexing) |
| **Real-Time & Messaging** | WebSockets / Firebase / Apache Kafka (event streaming for order states) |
| **Maps & Geolocation** | Google Maps Platform / Mapbox |
| **Payments** | Razorpay, Stripe, or Cashfree |
| **Cloud & DevOps** | AWS / Google Cloud Platform (Kubernetes, Docker, CI/CD) |

---

## 7. Monetization Strategy

1. **Restaurant Commissions:** 15%–25% commission on every food order value.
2. **Delivery & Platform Fees:** Distance-based delivery fees + flat platform fee per order + surge pricing during peak/bad weather.
3. **Advertising & Sponsored Listings:** Cost-per-click (CPC) or featured placement for restaurants in search results and home feeds.
4. **Subscription Membership:** Monthly/Quarterly recurring revenue from loyalty plans.
5. **Dining-Out Commission:** Small percentage fee on restaurant bills paid through the app.

---

## 8. Key Performance Indicators (KPIs)

* **Growth & Acquisition:** Monthly Active Users (MAU), New User Sign-ups, Customer Acquisition Cost (CAC).
* **Engagement & Retention:** Order Frequency per User, 30-Day Retention Rate, Cart-to-Order Conversion Rate.
* **Operational Efficiency:** Average Delivery Time (target $< 35\text{ mins}$), Order Cancellation Rate (target $< 2\%$), Rider Utilization Rate.
* **Financial:** Gross Order Value (GOV), Average Order Value (AOV), Take Rate, Contribution Margin per Order.

---

## 9. Phased Rollout Roadmap

* **Phase 1: MVP (Months 1–4)**
  * Launch in 1 pilot city (2–3 high-density zones).
  * Core Customer App (Browse, Order, Pay, Track), basic Restaurant Portal, and Android Delivery App.
* **Phase 2: Growth & Optimization (Months 5–8)**
  * AI-driven search & personalized recommendations, Veg-only mode, in-app chat support, multi-order batching for riders, and promo engine.
* **Phase 3: Ecosystem Expansion (Months 9–12)**
  * Dining-out & table reservations, Subscription Loyalty Program, Restaurant Ad Platform, and multi-city expansion.

---

## 10. Risks & Mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| **High Delivery Partner Churn** | Delayed deliveries, high cancellations | Competitive base pay, instant payouts, and peak-hour incentives. |
| **Fake Orders / Payment Fraud** | Financial loss | OTP verification, velocity checks, and limiting COD for new/flagged accounts. |
| **Peak-Hour System Downtime** | Lost revenue & brand damage | Auto-scaling cloud infrastructure, circuit breakers, and load testing before major holidays. |
| **Inaccurate Menu / Out-of-Stock Items** | Poor customer experience | Easy 1-tap stock toggles for merchants and automated penalties for repeated rejections. |