import React, { useState } from 'react';
import {
  Bell,
  Copy,
  Gift,
  HelpCircle,
  QrCode,
  ShieldCheck,
  Star,
  Ticket,
  User,
  Wallet,
} from 'lucide-react';
import type { BookingCategoryId } from '../../server';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import type {
  BookingView,
  CouponView,
  NotificationView,
  ReferralView,
  SupportTicketView,
  UserProfileView,
} from '../types/app';

interface UserDashboardProps {
  user: UserProfileView | null;
  sessionToken: string;
  bookings: BookingView[];
  coupons: CouponView[];
  notifications: NotificationView[];
  supportTickets: SupportTicketView[];
  referrals: ReferralView[];
  onOpenAuth: (tab?: 'login' | 'register' | 'otp' | 'admin') => void;
  onProfileUpdated: (user: UserProfileView) => void;
  onBookingUpdated: (booking: BookingView) => void;
  onTicketCreated: (ticket: SupportTicketView) => void;
  onNotificationsRead: () => void;
  onReviewSubmitted: () => void;
}

export const UserDashboard: React.FC<UserDashboardProps> = ({
  user,
  sessionToken,
  bookings,
  coupons,
  notifications,
  supportTickets,
  referrals,
  onOpenAuth,
  onProfileUpdated,
  onBookingUpdated,
  onTicketCreated,
  onNotificationsRead,
  onReviewSubmitted,
}) => {
  const [activeTab, setActiveTab] = useState<'bookings' | 'profile' | 'wallet' | 'support' | 'reviews'>('bookings');
  const [selectedQrBooking, setSelectedQrBooking] = useState<BookingView | null>(null);
  const [nameInput, setNameInput] = useState(user?.name || '');
  const [phoneInput, setPhoneInput] = useState(user?.phone || '');
  const [langInput, setLangInput] = useState(user?.preferredLanguage || 'en');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Support form
  const [supSubject, setSupSubject] = useState('');
  const [supCategory, setSupCategory] = useState('booking');
  const [supMessage, setSupMessage] = useState('');

  // Review form
  const [revCategory, setRevCategory] = useState<BookingCategoryId>('flight');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');

  if (!user) {
    return (
      <section className="max-w-3xl mx-auto my-12 p-8 border border-slate-200 rounded-xl bg-slate-50 text-center space-y-4">
        <User className="w-10 h-10 text-[#0B1F3A] mx-auto" />
        <h2 className="text-2xl font-bold text-[#0B1F3A]">Sign In to Access Your IND TICKET Account</h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          View your booking previews, QR e-tickets, wallet balance, coupons, referral rewards, notifications, and support tickets.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132F54] cursor-pointer"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="px-5 py-2.5 text-sm font-semibold text-[#0B1F3A] border border-slate-300 bg-white rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            Create Account
          </button>
        </div>
      </section>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) {
      setStatusMsg('Profile preference updated locally for your Google session.');
      onProfileUpdated({ ...user, name: nameInput, phone: phoneInput, preferredLanguage: langInput });
      return;
    }
    const res = await fetch('/api/user/profile', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      },
      body: JSON.stringify({ name: nameInput, phone: phoneInput, preferredLanguage: langInput }),
    });
    const data = await res.json();
    if (res.ok && data.user) {
      onProfileUpdated(data.user);
      setStatusMsg('Profile saved.');
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!sessionToken) return;
    const res = await fetch(`/api/bookings/${bookingId}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${sessionToken}` },
    });
    const data = await res.json();
    if (res.ok && data.booking) {
      onBookingUpdated(data.booking);
    }
  };

  const handleMarkNotificationsRead = async () => {
    if (!sessionToken) return;
    await fetch('/api/notifications/mark-read', {
      method: 'POST',
      headers: { Authorization: `Bearer ${sessionToken}` },
    });
    onNotificationsRead();
  };

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    const res = await fetch('/api/support', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      },
      body: JSON.stringify({ subject: supSubject, category: supCategory, message: supMessage }),
    });
    const data = await res.json();
    if (res.ok && data.ticket) {
      onTicketCreated(data.ticket);
      setSupSubject('');
      setSupMessage('');
      setStatusMsg('Support ticket submitted.');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      },
      body: JSON.stringify({
        category: revCategory,
        itemId: `${revCategory}-general`,
        rating: revRating,
        comment: revComment,
        authorName: user.name,
      }),
    });
    if (res.ok) {
      setRevComment('');
      setStatusMsg('Thank you! Your review has been published.');
      onReviewSubmitted();
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header Summary */}
      <div className="bg-[#0B1F3A] text-white rounded-xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs text-[#D4AF37] font-semibold tracking-wide">TRAVELER WORKSPACE</p>
          <h1 className="text-2xl font-bold mt-1">{user.name}</h1>
          <p className="text-xs text-slate-300 mt-1">
            {user.email} · OTP {user.otpVerified ? 'Verified' : 'Pending Verification'} · Referral {user.referralCode}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-4 border-t md:border-t-0 md:border-l border-white/15 pt-4 md:pt-0 md:pl-6">
          <div>
            <p className="text-xs text-slate-300">Previews</p>
            <p className="text-lg font-bold tabular-nums">{bookings.length}</p>
          </div>
          <div>
            <p className="text-xs text-slate-300">Wallet</p>
            <p className="text-lg font-bold tabular-nums">₹{user.walletBalanceINR.toLocaleString('en-IN')}</p>
          </div>
          <div>
            <p className="text-xs text-slate-300">Alerts</p>
            <p className="text-lg font-bold tabular-nums">{unreadCount}</p>
          </div>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {statusMsg}
        </div>
      )}

      {/* Sub-navigation tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'bookings', label: 'Bookings & QR Tickets', icon: Ticket },
          { id: 'profile', label: 'Profile & OTP', icon: ShieldCheck },
          { id: 'wallet', label: 'Wallet, Coupons & Referrals', icon: Wallet },
          { id: 'support', label: `Support & Alerts (${unreadCount})`, icon: HelpCircle },
          { id: 'reviews', label: 'Ratings & Reviews', icon: Star },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Bookings */}
      {activeTab === 'bookings' && (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <div className="p-8 border border-slate-200 rounded-xl text-center text-sm text-slate-500">
              No booking previews yet. Explore any category and generate a Demo QR Preview.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bookings.map((b) => (
                <div key={b.id} className="border border-slate-200 rounded-xl p-5 bg-white space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono text-slate-500">
                        {b.id} · {b.category.toUpperCase()}
                      </p>
                      <h3 className="text-base font-bold text-[#0B1F3A] mt-0.5">{b.itemTitle}</h3>
                      <p className="text-xs text-slate-600">{b.routeOrVenue} · {b.scheduleDate} · Qty {b.quantity}</p>
                    </div>
                    <span className="text-xs font-semibold text-amber-800 whitespace-nowrap">
                      {b.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-sm">
                    <span className="font-bold text-[#0B1F3A] tabular-nums">
                      ₹{b.totalAmountINR.toLocaleString('en-IN')}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedQrBooking(b)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>QR Ticket</span>
                      </button>
                      {b.status !== 'CANCELLED' && b.status !== 'REFUNDED' && (
                        <button
                          type="button"
                          onClick={() => handleCancelBooking(b.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                        >
                          Cancel / Refund
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedQrBooking && (
            <div className="border border-[#0B1F3A]/20 rounded-xl p-6 bg-slate-50 flex flex-col sm:flex-row items-center gap-6">
              <img
                src={selectedQrBooking.qrDataUrl}
                alt="QR E-Ticket Preview"
                className="w-40 h-40 rounded-lg border border-slate-200 bg-white p-2"
                referrerPolicy="no-referrer"
              />
              <div className="space-y-2 flex-1">
                <p className="text-xs font-bold text-amber-800">
                  DEMO PREVIEW ONLY — NOT A VALID BOARDING OR ENTRY TICKET
                </p>
                <h4 className="text-lg font-bold text-[#0B1F3A]">{selectedQrBooking.itemTitle}</h4>
                <p className="text-xs text-slate-600 font-mono">
                  Reference: {selectedQrBooking.id} · Payment: {selectedQrBooking.paymentStatus}
                </p>
                <p className="text-xs text-slate-600">
                  Route/Venue: {selectedQrBooking.routeOrVenue} · Date: {selectedQrBooking.scheduleDate} · Qty: {selectedQrBooking.quantity}
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedQrBooking(null)}
                  className="px-3 py-1.5 text-xs font-semibold bg-[#0B1F3A] text-white rounded-lg cursor-pointer"
                >
                  Close QR View
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Profile & OTP */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form onSubmit={handleSaveProfile} className="border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0B1F3A]">Profile Settings</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Language</label>
              <select
                value={langInput}
                onChange={(e) => setLangInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.name})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132F54] cursor-pointer"
            >
              Save Profile
            </button>
          </form>

          <div className="border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0B1F3A]">OTP Verification Status</h3>
            <p className="text-sm text-slate-600">
              Current status: <strong>{user.otpVerified ? 'Verified' : 'Not Verified'}</strong>
            </p>
            <button
              type="button"
              onClick={() => onOpenAuth('otp')}
              className="px-4 py-2 text-xs font-semibold text-[#0B1F3A] bg-[#D4AF37] rounded-lg hover:bg-[#c59f2a] cursor-pointer"
            >
              Verify Mobile / Email via OTP
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Wallet, Coupons & Referrals */}
      {activeTab === 'wallet' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="border border-slate-200 rounded-xl p-6 space-y-2">
            <div className="flex items-center gap-2 text-[#0B1F3A] font-bold">
              <Wallet className="w-4 h-4 text-[#D4AF37]" />
              <span>IND TICKET Wallet</span>
            </div>
            <p className="text-3xl font-bold text-[#0B1F3A] tabular-nums">
              ₹{user.walletBalanceINR.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-slate-500">
              Refund credits and verified referral rewards appear here once issued by Super Admin or connected payment gateway.
            </p>
          </div>

          <div className="border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#0B1F3A] font-bold">
              <Gift className="w-4 h-4 text-[#D4AF37]" />
              <span>Referral Program</span>
            </div>
            <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              <span className="font-mono text-sm font-bold text-[#0B1F3A]">{user.referralCode}</span>
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(user.referralCode)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1F3A] hover:underline cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Invited friends: {referrals.length}
            </p>
          </div>

          <div className="border border-slate-200 rounded-xl p-6 space-y-3">
            <h3 className="text-sm font-bold text-[#0B1F3A]">Available Coupons</h3>
            <div className="space-y-2">
              {coupons.map((c) => (
                <div key={c.code} className="p-2.5 rounded-lg border border-slate-200 text-xs flex items-center justify-between">
                  <div>
                    <p className="font-mono font-bold text-[#0B1F3A]">{c.code}</p>
                    <p className="text-slate-500">{c.discountPercent}% off · Max ₹{c.maxDiscountINR} · {c.category}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(c.code)}
                    className="text-[#0B1F3A] font-semibold hover:underline cursor-pointer"
                  >
                    Copy
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Support & Notifications */}
      {activeTab === 'support' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B1F3A] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#D4AF37]" />
                <span>Notifications</span>
              </h3>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkNotificationsRead}
                  className="text-xs font-semibold text-[#0B1F3A] hover:underline cursor-pointer"
                >
                  Mark all read
                </button>
              )}
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-500">No notifications yet.</p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className={`p-3 rounded-lg border text-xs ${n.read ? 'border-slate-200 bg-white' : 'border-[#D4AF37] bg-amber-50/40'}`}>
                    <p className="font-bold text-[#0B1F3A]">{n.title}</p>
                    <p className="text-slate-600 mt-0.5">{n.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0B1F3A]">Customer Support</h3>
            <form onSubmit={handleSupportSubmit} className="space-y-3">
              <input
                type="text"
                required
                value={supSubject}
                onChange={(e) => setSupSubject(e.target.value)}
                placeholder="Subject (e.g., Refund status or API query)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={supCategory}
                onChange={(e) => setSupCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="booking">Booking & Cancellation</option>
                <option value="payment">Payment & Refunds</option>
                <option value="account">Account & OTP</option>
                <option value="other">General Support</option>
              </select>
              <textarea
                required
                rows={3}
                value={supMessage}
                onChange={(e) => setSupMessage(e.target.value)}
                placeholder="Describe your issue..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132F54] cursor-pointer"
              >
                Submit Support Ticket
              </button>
            </form>
            {supportTickets.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-slate-100">
                {supportTickets.map((t) => (
                  <div key={t.id} className="p-2.5 rounded-lg border border-slate-200 text-xs">
                    <div className="flex justify-between font-bold text-[#0B1F3A]">
                      <span>{t.subject}</span>
                      <span>{t.status}</span>
                    </div>
                    {t.adminReply && <p className="mt-1 text-emerald-700">Reply: {t.adminReply}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 5: Reviews */}
      {activeTab === 'reviews' && (
        <form onSubmit={handleReviewSubmit} className="max-w-xl border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-bold text-[#0B1F3A]">Submit a Platform Rating & Review</h3>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={revCategory}
              onChange={(e) => setRevCategory(e.target.value as BookingCategoryId)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="bus">Bus</option>
              <option value="train">Train</option>
              <option value="flight">Flight</option>
              <option value="movie">Movie</option>
              <option value="cricket">Cricket</option>
              <option value="football">Football</option>
              <option value="concert">Concerts</option>
              <option value="event">Events</option>
              <option value="waterpark">Water Parks</option>
              <option value="hotel">Hotels</option>
              <option value="holiday">Holiday Packages</option>
            </select>
            <select
              value={revRating}
              onChange={(e) => setRevRating(Number(e.target.value))}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} Stars</option>
              ))}
            </select>
          </div>
          <textarea
            required
            rows={3}
            value={revComment}
            onChange={(e) => setRevComment(e.target.value)}
            placeholder="Share your experience..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132F54] cursor-pointer"
          >
            Publish Review
          </button>
        </form>
      )}
    </section>
  );
};
