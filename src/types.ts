export type DietaryType = 'veg' | 'non-veg' | 'egg';

export interface AddonOption {
  id: string;
  name: string;
  price: number;
}

export interface PortionOption {
  id: string;
  label: string;
  priceDelta: number;
}

export interface DishRecipe {
  origin: string;
  servings: string;
  prepMins: number;
  cookMins: number;
  difficulty: 'Easy' | 'Medium' | 'Chef';
  ingredients: string[];
  steps: string[];
  chefTip: string;
}

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  diet: DietaryType;
  price: number;
  description: string;
  image: string;
  rating: number;
  reviewsCount: number;
  isPopular: boolean;
  available: boolean;
  prepTimeMins: number;
  specialTags?: string[];
  portions?: PortionOption[];
  addons?: AddonOption[];
  recipe?: DishRecipe;
}

export interface CategoryRecord {
  id: string;
  name: string;
  description: string;
  image: string;
  order?: number;
}

export interface CategorySummary extends CategoryRecord {
  itemCount: number;
}

export interface OperatingHour {
  day: string;
  hours: string;
}

export interface PromoRecord {
  code: string;
  title: string;
  description: string;
  type: 'percent' | 'flat';
  value: number;
  maxDiscount: number;
  minOrder: number;
  active: boolean;
}

export interface RestaurantInfo {
  name: string;
  tagline: string;
  cuisines: string[];
  address: string;
  phone: string;
  phoneHref: string;
  googleRating: number;
  googleReviewCount: string;
  googleMapsUrl: string;
  costForTwo: number;
  deliveryTimeRange: string;
  freeDeliveryAbove: number;
  goldFreeDeliveryAbove: number;
  goldDiscountPercent: number;
  diningInstantDiscountPercent: number;
  services: string[];
  amenities: string[];
  operatingHours: OperatingHour[];
  isOpenNow: boolean;
  currentDayHours: string;
  activePromos: Array<{
    code: string;
    title: string;
    description: string;
    minOrder: number;
  }>;
}

export interface CartSelection {
  cartKey: string;
  itemId: string;
  quantity: number;
  portionId?: string;
  addonIds: string[];
  instructions?: string;
}

export interface SavedAddress {
  id: string;
  label: 'Home' | 'Work' | 'Other';
  address: string;
  landmark?: string;
  instructions?: string;
}

export interface QuotedLineItem {
  cartKey: string;
  itemId: string;
  name: string;
  diet: DietaryType;
  image: string;
  quantity: number;
  portionLabel?: string;
  addonNames: string[];
  unitPrice: number;
  lineTotal: number;
  instructions?: string;
  available: boolean;
}

export interface OrderQuote {
  items: QuotedLineItem[];
  subtotal: number;
  discount: number;
  goldDiscount: number;
  appliedPromoCode: string | null;
  promoMessage: string | null;
  packagingFee: number;
  deliveryFee: number;
  tax: number;
  tip: number;
  total: number;
  freeDeliveryGap: number;
  freeDeliveryThreshold: number;
  fulfillmentType: FulfillmentType;
  goldApplied: boolean;
}

export type FulfillmentType = 'delivery' | 'takeaway' | 'dine_in';

export type OrderStatus =
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'rejected';

export type PaymentMethod = 'upi' | 'card' | 'cod';

export interface OrderTimelineEvent {
  status: OrderStatus;
  timestamp: string;
  note: string;
}

export interface Order {
  id: string;
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  tableNumber?: string;
  address: string;
  landmark?: string;
  deliveryInstructions?: string;
  deliveryTags?: string[];
  scheduledSlot?: string;
  paymentMethod: PaymentMethod;
  upiHandle?: string;
  status: OrderStatus;
  rejectionReason?: string;
  estimatedPrepMins: number;
  riderName?: string;
  riderPhone?: string;
  items: QuotedLineItem[];
  subtotal: number;
  discount: number;
  goldDiscount: number;
  goldApplied: boolean;
  appliedPromoCode: string | null;
  packagingFee: number;
  deliveryFee: number;
  tax: number;
  tip: number;
  total: number;
  createdAt: string;
  updatedAt: string;
  timeline: OrderTimelineEvent[];
}

export interface Review {
  id: string;
  authorName: string;
  rating: number;
  dishOrdered: string;
  comment: string;
  createdAt: string;
}

export interface Reservation {
  id: string;
  guestName: string;
  guestPhone: string;
  partySize: number;
  date: string;
  timeSlot: string;
  seatingPreference: 'Indoor' | 'Outdoor';
  assignedTable?: string;
  notes?: string;
  status: 'Confirmed' | 'Seated' | 'Cancelled';
  createdAt: string;
}

export interface BillPayment {
  id: string;
  tableNumber: string;
  guestName: string;
  guestPhone: string;
  billAmount: number;
  instantDiscount: number;
  goldDiscount: number;
  finalAmount: number;
  paymentMethod: 'upi' | 'card';
  goldApplied: boolean;
  status: 'Paid';
  createdAt: string;
}

export interface PartnerAnalytics {
  totalOrders: number;
  activeOrders: number;
  deliveredOrders: number;
  totalRevenue: number;
  billPaymentsTotal: number;
  averageOrderValue: number;
  averageRating: number;
  topDishes: Array<{ name: string; count: number; revenue: number }>;
  dailySales: Array<{ date: string; label: string; orders: number; revenue: number }>;
  pendingReservations: number;
}

export type CrmSegment = 'VIP' | 'Repeat' | 'New' | 'At Risk' | 'Lead';
export type CrmFollowUpStatus = 'none' | 'pending' | 'contacted' | 'resolved';

export interface CrmCustomerProfile {
  key: string;
  name: string;
  phone: string;
  email: string;
  tags: string[];
  notes: string;
  birthday?: string;
  anniversary?: string;
  followUpStatus: CrmFollowUpStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CrmContactRecord {
  id: string;
  name: string;
  phone: string;
  email?: string;
  message: string;
  createdAt: string;
}

export interface CrmNewsletterRecord {
  email: string;
  subscribedAt: string;
}

export interface CrmCustomerSummary {
  key: string;
  name: string;
  phone: string;
  email: string;
  tags: string[];
  notes: string;
  birthday?: string;
  anniversary?: string;
  followUpStatus: CrmFollowUpStatus;
  segment: CrmSegment;
  sources: string[];
  totalOrders: number;
  totalSpend: number;
  billSpend: number;
  lifetimeValue: number;
  avgOrderValue: number;
  reservationsCount: number;
  billPaymentsCount: number;
  reviewsCount: number;
  contactsCount: number;
  avgRating: number | null;
  goldMember: boolean;
  newsletterSubscribed: boolean;
  favoriteDishes: Array<{ name: string; count: number }>;
  lastActivityAt: string;
  firstSeenAt: string;
  lastOrderAt: string | null;
  orders: Order[];
  reservations: Reservation[];
  billPayments: BillPayment[];
  reviews: Review[];
  contacts: CrmContactRecord[];
  hasProfile: boolean;
}

export interface CrmOverview {
  summary: {
    totalCustomers: number;
    vipCount: number;
    repeatCount: number;
    atRiskCount: number;
    repeatRate: number;
    totalLtv: number;
    pendingFollowUps: number;
    inquiriesCount: number;
    newsletterCount: number;
  };
  customers: CrmCustomerSummary[];
  contacts: CrmContactRecord[];
  newsletter: CrmNewsletterRecord[];
}

