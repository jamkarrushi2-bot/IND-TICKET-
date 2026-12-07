import type { BookingCategoryId } from '../../server';

export type ActiveView = 'explore' | 'account' | 'admin' | 'api-guide';

export interface UserProfileView {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'user' | 'admin';
  otpVerified: boolean;
  preferredLanguage: string;
  walletBalanceINR: number;
  referralCode: string;
  createdAt: string;
}

export interface BookingView {
  id: string;
  userId: string;
  userEmail: string;
  category: BookingCategoryId;
  itemId: string;
  itemTitle: string;
  routeOrVenue: string;
  scheduleDate: string;
  quantity: number;
  baseAmountINR: number;
  commissionINR: number;
  discountINR: number;
  totalAmountINR: number;
  couponCode?: string;
  status: 'DEMO_PREVIEW' | 'AWAITING_PROVIDER' | 'CANCELLED' | 'REFUND_REQUESTED' | 'REFUNDED';
  isDemoMode: boolean;
  providerId: string;
  paymentStatus: 'UNPAID_DEMO' | 'PROVIDER_NOT_CONFIGURED' | 'GATEWAY_ORDER_CREATED' | 'REFUND_PENDING' | 'REFUNDED';
  qrDataUrl: string;
  qrPayload: string;
  createdAt: string;
  updatedAt: string;
}

export interface CouponView {
  code: string;
  discountPercent: number;
  maxDiscountINR: number;
  minOrderINR: number;
  category: string;
  active: boolean;
  updatedAt: string;
}

export interface SupportTicketView {
  id: string;
  userId: string;
  userEmail: string;
  subject: string;
  category: string;
  message: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  adminReply?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewView {
  id: string;
  userId: string;
  authorName: string;
  category: BookingCategoryId;
  itemId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface NotificationView {
  id: string;
  userId: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface ReferralView {
  id: string;
  referrerId: string;
  referralCode: string;
  inviteeEmail: string;
  status: 'PENDING' | 'CREDITED';
  rewardINR: number;
  createdAt: string;
}

export interface ProviderItem {
  id: string;
  name: string;
  categories: string[];
  configured: boolean;
  envKeys: string[];
}

export interface ProviderStatusResponse {
  demoMode: boolean;
  paymentsConfigured: boolean;
  providers: ProviderItem[];
}

export interface AdminOverviewData {
  analytics: {
    totalUsers: number;
    totalBookingPreviews: number;
    totalPreviewVolumeINR: number;
    estimatedCommissionINR: number;
    openSupportTickets: number;
    activeCoupons: number;
    categoryCounts: Record<string, number>;
  };
  users: UserProfileView[];
  bookings: BookingView[];
  coupons: CouponView[];
  supportTickets: SupportTicketView[];
  commissionByCategory: Record<BookingCategoryId, number>;
  enabledCategories: Record<BookingCategoryId, boolean>;
  enabledLanguages: string[];
  providers: ProviderStatusResponse;
}
