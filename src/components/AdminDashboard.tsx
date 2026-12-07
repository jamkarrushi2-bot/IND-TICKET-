import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Download,
  Globe2,
  KeyRound,
  MessageSquare,
  Percent,
  Tag,
  Ticket,
  Users,
} from 'lucide-react';
import type { BookingCategoryId } from '../../server';
import { CATEGORY_LIST } from '../data/catalog';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import type { AdminOverviewData, UserProfileView } from '../types/app';

interface AdminDashboardProps {
  user: UserProfileView | null;
  sessionToken: string;
  onOpenAdminAuth: () => void;
  onConfigUpdated: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  sessionToken,
  onOpenAdminAuth,
  onConfigUpdated,
}) => {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [activeTab, setActiveTab] = useState<'analytics' | 'users' | 'bookings' | 'categories' | 'coupons' | 'languages' | 'support'>('analytics');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Coupon form state
  const [couponCode, setCouponCode] = useState('');
  const [couponPct, setCouponPct] = useState(10);
  const [couponMax, setCouponMax] = useState(500);
  const [couponMin, setCouponMin] = useState(500);
  const [couponCat, setCouponCat] = useState('all');

  // Support reply state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const loadOverview = async () => {
    if (!sessionToken || user?.role !== 'admin') return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not load admin overview.');
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [sessionToken, user?.role]);

  if (!user || user.role !== 'admin' || !sessionToken) {
    return (
      <section className="max-w-2xl mx-auto my-12 p-8 border border-slate-200 rounded-xl bg-slate-50 text-center space-y-4">
        <KeyRound className="w-10 h-10 text-[#D4AF37] mx-auto" />
        <h2 className="text-2xl font-bold text-[#0B1F3A]">Super Admin Console</h2>
        <p className="text-sm text-slate-600">
          Authenticate with your Super Admin passcode to manage users, bookings, refunds, category commissions, coupons, languages, analytics, and support tickets.
        </p>
        <button
          type="button"
          onClick={onOpenAdminAuth}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132F54] cursor-pointer"
        >
          Open Super Admin Login
        </button>
      </section>
    );
  }

  const handleDownloadCsv = () => {
    if (!data) return;
    const headers = ['BookingID', 'Email', 'Category', 'Title', 'Date', 'Quantity', 'TotalINR', 'CommissionINR', 'Status', 'PaymentStatus'];
    const rows = data.bookings.map((b) => [
      b.id,
      b.userEmail,
      b.category,
      `"${b.itemTitle.replace(/"/g, '""')}"`,
      b.scheduleDate,
      b.quantity,
      b.totalAmountINR,
      b.commissionINR,
      b.status,
      b.paymentStatus,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ind-ticket-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveSettings = async (
    nextCommissions: Record<BookingCategoryId, number>,
    nextCategories: Record<BookingCategoryId, boolean>,
    nextLanguages: string[],
  ) => {
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      },
      body: JSON.stringify({
        commissionByCategory: nextCommissions,
        enabledCategories: nextCategories,
        enabledLanguages: nextLanguages,
      }),
    });
    if (res.ok) {
      setNotice('Platform settings saved.');
      await loadOverview();
      onConfigUpdated();
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      },
      body: JSON.stringify({
        code: couponCode,
        discountPercent: couponPct,
        maxDiscountINR: couponMax,
        minOrderINR: couponMin,
        category: couponCat,
        active: true,
      }),
    });
    if (res.ok) {
      setCouponCode('');
      setNotice('Coupon saved.');
      await loadOverview();
      onConfigUpdated();
    }
  };

  const handleBookingAction = async (bookingId: string, status: 'REFUNDED' | 'CANCELLED') => {
    const res = await fetch(`/api/admin/bookings/${bookingId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      },
      body: JSON.stringify({
        status,
        paymentStatus: status === 'REFUNDED' ? 'REFUNDED' : 'UNPAID_DEMO',
      }),
    });
    if (res.ok) {
      setNotice(`Booking ${bookingId} updated to ${status}.`);
      loadOverview();
    }
  };

  const handleCreditWallet = async (userId: string, amountINR: number) => {
    const res = await fetch(`/api/admin/users/${userId}/wallet-credit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      },
      body: JSON.stringify({ amountINR }),
    });
    if (res.ok) {
      setNotice('Wallet balance updated.');
      loadOverview();
    }
  };

  const handleResolveSupport = async (ticketId: string) => {
    const res = await fetch(`/api/admin/support/${ticketId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      },
      body: JSON.stringify({
        status: 'RESOLVED',
        adminReply: replyDrafts[ticketId] || 'Resolved by IND TICKET Super Admin.',
      }),
    });
    if (res.ok) {
      setNotice(`Ticket ${ticketId} resolved.`);
      loadOverview();
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-semibold text-[#D4AF37] tracking-wide">SUPER ADMIN CONTROL DESK</p>
          <h1 className="text-2xl font-bold text-[#0B1F3A]">IND TICKET Operations &amp; Analytics</h1>
        </div>
        <button
          type="button"
          onClick={handleDownloadCsv}
          disabled={!data}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132F54] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV Report</span>
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
      {notice && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">{notice}</div>}

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
          { id: 'users', label: 'Users & Wallets', icon: Users },
          { id: 'bookings', label: 'Bookings & Refunds', icon: Ticket },
          { id: 'categories', label: 'Categories & Commissions', icon: Percent },
          { id: 'coupons', label: 'Coupons', icon: Tag },
          { id: 'languages', label: 'Languages', icon: Globe2 },
          { id: 'support', label: 'Support Desk', icon: MessageSquare },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === t.id ? 'bg-[#0B1F3A] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {loading && <p className="text-sm text-slate-500">Loading operations data...</p>}

      {data && activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 border border-slate-200 rounded-xl">
              <p className="text-xs text-slate-500">Registered Users</p>
              <p className="text-2xl font-bold text-[#0B1F3A] tabular-nums mt-1">{data.analytics.totalUsers}</p>
            </div>
            <div className="p-5 border border-slate-200 rounded-xl">
              <p className="text-xs text-slate-500">Booking Previews</p>
              <p className="text-2xl font-bold text-[#0B1F3A] tabular-nums mt-1">{data.analytics.totalBookingPreviews}</p>
            </div>
            <div className="p-5 border border-slate-200 rounded-xl">
              <p className="text-xs text-slate-500">Estimated Volume</p>
              <p className="text-2xl font-bold text-[#0B1F3A] tabular-nums mt-1">
                ₹{data.analytics.totalPreviewVolumeINR.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="p-5 border border-slate-200 rounded-xl">
              <p className="text-xs text-slate-500">Projected Commission</p>
              <p className="text-2xl font-bold text-[#D4AF37] tabular-nums mt-1">
                ₹{data.analytics.estimatedCommissionINR.toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-6">
            <h3 className="text-sm font-bold text-[#0B1F3A] mb-4">Authorized Provider Readiness</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.providers.providers.map((p) => (
                <div key={p.id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-[#0B1F3A]">{p.name}</p>
                    <p className="text-slate-500 font-mono">{p.envKeys.join(', ')}</p>
                  </div>
                  <span className={`font-semibold ${p.configured ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {p.configured ? 'Connected' : 'Demo Mode'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {data && activeTab === 'users' && (
        <div className="border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Name</th>
                <th className="py-3 px-4 font-semibold">Email</th>
                <th className="py-3 px-4 font-semibold">OTP</th>
                <th className="py-3 px-4 font-semibold text-right">Wallet (INR)</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4 font-medium text-[#0B1F3A]">{u.name}</td>
                  <td className="py-3 px-4 text-slate-600">{u.email}</td>
                  <td className="py-3 px-4">{u.otpVerified ? 'Verified' : 'Pending'}</td>
                  <td className="py-3 px-4 text-right tabular-nums font-semibold">₹{u.walletBalanceINR.toLocaleString('en-IN')}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleCreditWallet(u.id, 100)}
                      className="px-2.5 py-1 text-xs font-semibold text-[#0B1F3A] border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                    >
                      +₹100 Credit
                    </button>
                  </td>
                </tr>
              ))}
              {data.users.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">No registered users yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {data && activeTab === 'bookings' && (
        <div className="border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Ref</th>
                <th className="py-3 px-4 font-semibold">User</th>
                <th className="py-3 px-4 font-semibold">Item</th>
                <th className="py-3 px-4 font-semibold text-right">Total</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Refund Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.bookings.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 px-4 font-mono">{b.id}</td>
                  <td className="py-3 px-4">{b.userEmail}</td>
                  <td className="py-3 px-4 font-medium">{b.itemTitle}</td>
                  <td className="py-3 px-4 text-right tabular-nums">₹{b.totalAmountINR.toLocaleString('en-IN')}</td>
                  <td className="py-3 px-4">{b.status}</td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => handleBookingAction(b.id, 'REFUNDED')}
                      className="px-2.5 py-1 border border-slate-300 rounded font-semibold hover:bg-slate-100 cursor-pointer"
                    >
                      Mark Refunded
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBookingAction(b.id, 'CANCELLED')}
                      className="px-2.5 py-1 border border-red-200 text-red-700 rounded font-semibold hover:bg-red-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </td>
                </tr>
              ))}
              {data.bookings.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">No booking previews recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {data && activeTab === 'categories' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORY_LIST.map((cat) => {
            const enabled = data.enabledCategories[cat.id];
            const comm = data.commissionByCategory[cat.id] ?? 5;
            return (
              <div key={cat.id} className="p-4 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-[#0B1F3A] uppercase">{cat.id}</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleSaveSettings(
                        data.commissionByCategory,
                        { ...data.enabledCategories, [cat.id]: !enabled },
                        data.enabledLanguages,
                      )
                    }
                    className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                      enabled ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {enabled ? 'Active' : 'Disabled'}
                  </button>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">Commission (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={comm}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setData({
                        ...data,
                        commissionByCategory: { ...data.commissionByCategory, [cat.id]: val },
                      });
                    }}
                    onBlur={() =>
                      handleSaveSettings(
                        data.commissionByCategory,
                        data.enabledCategories,
                        data.enabledLanguages,
                      )
                    }
                    className="w-20 px-2 py-1 border border-slate-300 rounded text-right tabular-nums"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {data && activeTab === 'coupons' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form onSubmit={handleCreateCoupon} className="border border-slate-200 rounded-xl p-6 space-y-3">
            <h3 className="text-base font-bold text-[#0B1F3A]">Create / Update Coupon</h3>
            <input
              type="text"
              required
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="COUPON CODE (e.g. DIWALI20)"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg uppercase"
            />
            <div className="grid grid-cols-3 gap-2">
              <input type="number" value={couponPct} onChange={(e) => setCouponPct(Number(e.target.value))} placeholder="% Off" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input type="number" value={couponMax} onChange={(e) => setCouponMax(Number(e.target.value))} placeholder="Max ₹" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input type="number" value={couponMin} onChange={(e) => setCouponMin(Number(e.target.value))} placeholder="Min ₹" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <select value={couponCat} onChange={(e) => setCouponCat(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option value="all">All Categories</option>
              {CATEGORY_LIST.map((c) => (
                <option key={c.id} value={c.id}>{c.id}</option>
              ))}
            </select>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg cursor-pointer">
              Save Coupon
            </button>
          </form>

          <div className="border border-slate-200 rounded-xl p-6 space-y-2">
            <h3 className="text-base font-bold text-[#0B1F3A]">Active Coupons</h3>
            {data.coupons.map((c) => (
              <div key={c.code} className="p-3 border border-slate-200 rounded-lg flex justify-between text-xs">
                <span className="font-mono font-bold text-[#0B1F3A]">{c.code}</span>
                <span>{c.discountPercent}% off · Max ₹{c.maxDiscountINR} · {c.category}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {data && activeTab === 'languages' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {SUPPORTED_LANGUAGES.map((lang) => {
            const enabled = data.enabledLanguages.includes(lang.code);
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  const next = enabled
                    ? data.enabledLanguages.filter((l) => l !== lang.code)
                    : [...data.enabledLanguages, lang.code];
                  if (next.length > 0) {
                    handleSaveSettings(data.commissionByCategory, data.enabledCategories, next);
                  }
                }}
                className={`p-3 rounded-xl border text-left text-xs cursor-pointer ${
                  enabled ? 'border-[#0B1F3A] bg-[#0B1F3A]/5' : 'border-slate-200 opacity-60'
                }`}
              >
                <p className="font-bold text-[#0B1F3A]">{lang.nativeName}</p>
                <p className="text-slate-500">{lang.name} · {enabled ? 'Enabled' : 'Hidden'}</p>
              </button>
            );
          })}
        </div>
      )}

      {data && activeTab === 'support' && (
        <div className="space-y-3">
          {data.supportTickets.length === 0 ? (
            <p className="text-sm text-slate-500">No support tickets yet.</p>
          ) : (
            data.supportTickets.map((t) => (
              <div key={t.id} className="p-4 border border-slate-200 rounded-xl space-y-2 text-xs">
                <div className="flex justify-between font-bold text-[#0B1F3A]">
                  <span>{t.id} · {t.subject} ({t.userEmail})</span>
                  <span>{t.status}</span>
                </div>
                <p className="text-slate-600">{t.message}</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={replyDrafts[t.id] ?? t.adminReply ?? ''}
                    onChange={(e) => setReplyDrafts({ ...replyDrafts, [t.id]: e.target.value })}
                    placeholder="Write admin resolution..."
                    className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => handleResolveSupport(t.id)}
                    className="px-3 py-1.5 bg-[#0B1F3A] text-white font-semibold rounded-lg cursor-pointer"
                  >
                    Resolve
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
};
