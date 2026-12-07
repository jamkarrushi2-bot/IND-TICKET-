import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, CreditCard, QrCode, Tag, X } from 'lucide-react';
import type { CatalogItem } from '../data/catalog';
import type { BookingView, CouponView, UserProfileView } from '../types/app';

interface BookingPreviewModalProps {
  item: CatalogItem | null;
  user: UserProfileView | null;
  sessionToken: string;
  commissionPercent: number;
  coupons: CouponView[];
  demoTicketWarning: string;
  onClose: () => void;
  onRequireAuth: () => void;
  onBookingCreated: (booking: BookingView) => void;
}

export const BookingPreviewModal: React.FC<BookingPreviewModalProps> = ({
  item,
  user,
  sessionToken,
  commissionPercent,
  coupons,
  demoTicketWarning,
  onClose,
  onRequireAuth,
  onBookingCreated,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [scheduleDate, setScheduleDate] = useState('2026-12-20');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponView | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdBooking, setCreatedBooking] = useState<BookingView | null>(null);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pricing = useMemo(() => {
    if (!item) return { base: 0, commission: 0, discount: 0, total: 0 };
    const base = item.priceINR * quantity;
    const commission = Math.round((base * commissionPercent) / 100);
    let discount = 0;
    if (appliedCoupon && base >= appliedCoupon.minOrderINR) {
      discount = Math.min(appliedCoupon.maxDiscountINR, Math.round((base * appliedCoupon.discountPercent) / 100));
    }
    const total = Math.max(0, base + commission - discount);
    return { base, commission, discount, total };
  }, [item, quantity, commissionPercent, appliedCoupon]);

  if (!item) return null;

  const handleApplyCoupon = () => {
    setCouponError(null);
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setAppliedCoupon(null);
      return;
    }
    const found = coupons.find(
      (c) => c.code === code && c.active && (c.category === 'all' || c.category === item.category),
    );
    if (!found) {
      setCouponError('Coupon not valid for this category.');
      return;
    }
    if (pricing.base < found.minOrderINR) {
      setCouponError(`Minimum order ₹${found.minOrderINR.toLocaleString('en-IN')} required.`);
      return;
    }
    setAppliedCoupon(found);
  };

  const handleCreatePreview = async () => {
    if (!user || !sessionToken) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    setError(null);
    setPaymentMessage(null);
    try {
      const res = await fetch('/api/bookings/preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          category: item.category,
          itemId: item.id,
          itemTitle: item.title,
          routeOrVenue: item.cityOrRoute,
          scheduleDate,
          quantity,
          unitPriceINR: item.priceINR,
          couponCode: appliedCoupon?.code,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create booking preview.');
      setCreatedBooking(data.booking);
      onBookingCreated(data.booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview creation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckPaymentGateway = async () => {
    if (!createdBooking || !sessionToken) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/payments/create-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ bookingId: createdBooking.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Payment check failed.');
      setPaymentMessage(data.message || `Gateway initialized: ${data.gateway}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment check failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3A]/65 backdrop-blur-sm p-4 overflow-y-auto" role="dialog" aria-modal="true">
      <div className="w-full max-w-xl bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 bg-[#0B1F3A] text-white">
          <div>
            <p className="text-xs text-[#D4AF37] font-semibold tracking-wide">
              {item.category.toUpperCase()} · {item.providerLabel}
            </p>
            <h2 className="text-lg font-bold">{item.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>Demo Mode Transparency:</strong> {demoTicketWarning}. Real tickets and payment receipts are only issued when authorized partner &amp; payment APIs are connected.
            </span>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {!createdBooking ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Travel / Event Date</label>
                  <input
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tickets / Guests</label>
                  <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="px-4 py-2 text-sm font-bold text-[#0B1F3A] hover:bg-slate-100 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="flex-1 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                      className="px-4 py-2 text-sm font-bold text-[#0B1F3A] hover:bg-slate-100 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Apply Promo Coupon</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Try INDWELCOME, FLYROYAL, MATCHDAY"
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg uppercase focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-4 py-2 text-xs font-semibold text-[#0B1F3A] border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="mt-1 text-xs text-red-600">{couponError}</p>}
                {appliedCoupon && (
                  <p className="mt-1 text-xs text-emerald-700 font-medium">
                    Applied {appliedCoupon.code} ({appliedCoupon.discountPercent}% off up to ₹{appliedCoupon.maxDiscountINR})
                  </p>
                )}
              </div>

              <div className="border-t border-b border-slate-200 py-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Base Fare ({quantity} × ₹{item.priceINR.toLocaleString('en-IN')})</span>
                  <span className="tabular-nums font-medium">₹{pricing.base.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Platform Convenience ({commissionPercent}%)</span>
                  <span className="tabular-nums font-medium">₹{pricing.commission.toLocaleString('en-IN')}</span>
                </div>
                {pricing.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Coupon Discount</span>
                    <span className="tabular-nums font-medium">-₹{pricing.discount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-100 text-base font-bold text-[#0B1F3A]">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">₹{pricing.total.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCreatePreview}
                disabled={submitting}
                className="w-full py-3 px-4 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#132F54] transition-colors cursor-pointer"
              >
                {user
                  ? submitting
                    ? 'Generating Demo QR Preview...'
                    : 'Generate Demo QR E-Ticket Preview'
                  : 'Sign In to Save Booking Preview'}
              </button>
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl border border-slate-200 bg-slate-50">
                <div className="bg-white p-2 rounded-lg border border-slate-200 shrink-0">
                  <img
                    src={createdBooking.qrDataUrl}
                    alt="Demo preview QR code"
                    className="w-36 h-36 object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="space-y-1.5 text-sm">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                    <QrCode className="w-4 h-4" />
                    <span>STATUS: {createdBooking.status}</span>
                  </div>
                  <p className="font-mono text-xs text-slate-500">REF: {createdBooking.id}</p>
                  <p className="font-bold text-[#0B1F3A]">{createdBooking.itemTitle}</p>
                  <p className="text-xs text-slate-600">
                    {createdBooking.routeOrVenue} · {createdBooking.scheduleDate} · Qty {createdBooking.quantity}
                  </p>
                  <p className="text-sm font-bold text-[#0B1F3A] tabular-nums">
                    Estimated Fare: ₹{createdBooking.totalAmountINR.toLocaleString('en-IN')} ({createdBooking.paymentStatus})
                  </p>
                </div>
              </div>

              {paymentMessage && (
                <div className="p-3 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0B1F3A] shrink-0 mt-0.5" />
                  <span>{paymentMessage}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={handleCheckPaymentGateway}
                  disabled={submitting}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#D4AF37] text-[#0B1F3A] text-sm font-semibold hover:bg-[#c59f2a] cursor-pointer"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Test Authorized Payment Gateway</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="py-2.5 px-4 rounded-lg border border-slate-300 text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
