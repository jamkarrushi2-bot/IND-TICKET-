import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  AlertTriangle,
  Bus,
  Compass,
  Film,
  Flame,
  Globe,
  Hotel,
  KeyRound,
  Music,
  Palmtree,
  Plane,
  Search,
  Sparkles,
  Star,
  Ticket,
  Train,
  Trophy,
  User,
  Waves,
} from 'lucide-react';
import type { BookingCategoryId } from '../server';
import { AdminDashboard } from './components/AdminDashboard';
import { ApiIntegrationGuide } from './components/ApiIntegrationGuide';
import { AuthModal } from './components/AuthModal';
import { BookingPreviewModal } from './components/BookingPreviewModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { UserDashboard } from './components/UserDashboard';
import { CATALOG_ITEMS, CATEGORY_LIST, type CatalogItem } from './data/catalog';
import { auth, testConnection } from './firebase';
import { getTranslation, SUPPORTED_LANGUAGES } from './i18n/translations';
import type {
  ActiveView,
  BookingView,
  CouponView,
  NotificationView,
  ProviderStatusResponse,
  ReferralView,
  ReviewView,
  SupportTicketView,
  UserProfileView,
} from './types/app';

const CATEGORY_ICONS: Record<BookingCategoryId, React.ComponentType<{ className?: string }>> = {
  bus: Bus,
  train: Train,
  flight: Plane,
  movie: Film,
  cricket: Trophy,
  football: Trophy,
  concert: Music,
  event: Sparkles,
  waterpark: Waves,
  hotel: Hotel,
  holiday: Palmtree,
};

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('explore');
  const [language, setLanguage] = useState<string>('en');
  const [selectedCategory, setSelectedCategory] = useState<BookingCategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxPriceINR, setMaxPriceINR] = useState<number>(30000);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');

  // Auth & session state (memory-only Bearer token per security best practices)
  const [sessionToken, setSessionToken] = useState<string>('');
  const [user, setUser] = useState<UserProfileView | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register' | 'otp' | 'admin'>('login');

  // Platform config & dynamic data
  const [providerStatus, setProviderStatus] = useState<ProviderStatusResponse | null>(null);
  const [commissionByCategory, setCommissionByCategory] = useState<Record<BookingCategoryId, number>>({
    bus: 5, train: 2, flight: 4, movie: 8, cricket: 6, football: 6,
    concert: 8, event: 7, waterpark: 10, hotel: 12, holiday: 10,
  });
  const [enabledCategories, setEnabledCategories] = useState<Record<BookingCategoryId, boolean>>({
    bus: true, train: true, flight: true, movie: true, cricket: true, football: true,
    concert: true, event: true, waterpark: true, hotel: true, holiday: true,
  });
  const [enabledLanguages, setEnabledLanguages] = useState<string[]>(SUPPORTED_LANGUAGES.map((l) => l.code));
  const [coupons, setCoupons] = useState<CouponView[]>([]);
  const [reviews, setReviews] = useState<ReviewView[]>([]);

  // User data
  const [bookings, setBookings] = useState<BookingView[]>([]);
  const [notifications, setNotifications] = useState<NotificationView[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicketView[]>([]);
  const [referrals, setReferrals] = useState<ReferralView[]>([]);

  // Active booking modal
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);

  const t = useMemo(() => getTranslation(language), [language]);
  const currentLangMeta = useMemo(
    () => SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0],
    [language],
  );

  const fetchPlatformState = async () => {
    try {
      const [provRes, cfgRes] = await Promise.all([
        fetch('/api/providers/status'),
        fetch('/api/platform/config'),
      ]);
      if (provRes.ok) {
        setProviderStatus(await provRes.json());
      }
      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        if (cfg.commissionByCategory) setCommissionByCategory(cfg.commissionByCategory);
        if (cfg.enabledCategories) setEnabledCategories(cfg.enabledCategories);
        if (cfg.enabledLanguages) setEnabledLanguages(cfg.enabledLanguages);
        if (cfg.coupons) setCoupons(cfg.coupons);
        if (cfg.reviews) setReviews(cfg.reviews);
      }
    } catch {
      // Offline cache fallback
    }
  };

  const fetchUserWorkspace = async (token: string) => {
    if (!token) return;
    try {
      const res = await fetch('/api/user/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) setUser(data.user);
        if (data.bookings) setBookings(data.bookings);
        if (data.notifications) setNotifications(data.notifications);
        if (data.supportTickets) setSupportTickets(data.supportTickets);
        if (data.referrals) setReferrals(data.referrals);
      }
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    testConnection();
    fetchPlatformState();

    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser && !sessionToken) {
        setUser({
          id: fbUser.uid,
          name: fbUser.displayName || 'IND TICKET Traveler',
          email: fbUser.email || '',
          phone: fbUser.phoneNumber || '',
          role: fbUser.email === 'jamkarrushi2@gmail.com' ? 'admin' : 'user',
          otpVerified: fbUser.emailVerified,
          preferredLanguage: language,
          walletBalanceINR: 0,
          referralCode: `IND${fbUser.uid.slice(0, 5).toUpperCase()}`,
          createdAt: new Date().toISOString(),
        });
      }
    });
    return unsub;
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = CATALOG_ITEMS.filter((item) => {
      if (!enabledCategories[item.category]) return false;
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (item.priceINR > maxPriceINR) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.cityOrRoute.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.priceINR - b.priceINR);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.priceINR - a.priceINR);
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [enabledCategories, selectedCategory, maxPriceINR, searchQuery, sortBy]);

  const handleAuthSuccess = (token: string, authedUser: UserProfileView) => {
    setSessionToken(token);
    setUser(authedUser);
    if (token) {
      fetchUserWorkspace(token);
    }
    if (authedUser.role === 'admin') {
      setActiveView('admin');
    }
  };

  const handleSignOut = async () => {
    setSessionToken('');
    setUser(null);
    setBookings([]);
    setNotifications([]);
    setSupportTickets([]);
    setReferrals([]);
    await signOut(auth).catch(() => {});
    setActiveView('explore');
  };

  const visibleLanguages = useMemo(
    () => SUPPORTED_LANGUAGES.filter((l) => enabledLanguages.includes(l.code)),
    [enabledLanguages],
  );

  return (
    <div dir={currentLangMeta.dir} className="min-h-screen flex flex-col bg-white text-[#0B1F3A] pb-16 md:pb-0">
      {/* Zone-3 Strict Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('explore')}
            className="text-xl font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            IND TICKET
          </button>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setActiveView('explore')}
              className={`hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'explore' ? 'text-[#0B1F3A] font-semibold underline underline-offset-8 decoration-[#D4AF37] decoration-2' : ''
              }`}
            >
              {t.navExplore}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('account')}
              className={`hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'account' ? 'text-[#0B1F3A] font-semibold underline underline-offset-8 decoration-[#D4AF37] decoration-2' : ''
              }`}
            >
              {t.navAccount}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('admin')}
              className={`hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'admin' ? 'text-[#0B1F3A] font-semibold underline underline-offset-8 decoration-[#D4AF37] decoration-2' : ''
              }`}
            >
              {t.navAdmin}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('api-guide')}
              className={`hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'api-guide' ? 'text-[#0B1F3A] font-semibold underline underline-offset-8 decoration-[#D4AF37] decoration-2' : ''
              }`}
            >
              {t.navApiGuide}
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2 text-xs font-semibold text-[#0B1F3A] border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user.name.split(' ')[0]} · Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthModalTab('login');
                  setAuthModalOpen(true);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132F54] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.signInBtn}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Workspace Utility Toolbar: Demo Mode Notice + 20-Language Selector + PWA Install */}
      <div className="bg-[#0B1F3A] text-white border-b border-[#D4AF37]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2 text-xs text-slate-200">
            <AlertTriangle className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>
              {providerStatus?.demoMode === false ? 'Authorized Live Partner Mode Active' : t.demoBanner}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="inline-flex items-center gap-1.5 bg-white/10 border border-white/20 rounded-lg px-2.5 py-1.5">
              <Globe className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
              <select
                aria-label="Select Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-transparent text-xs font-medium text-white focus:outline-none cursor-pointer"
              >
                {visibleLanguages.map((lang) => (
                  <option key={lang.code} value={lang.code} className="text-[#0B1F3A] bg-white">
                    {lang.nativeName} — {lang.name}
                  </option>
                ))}
              </select>
            </div>
            <PWAInstallButton label={t.installApp} />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1">
        {activeView === 'explore' && (
          <>
            {/* Hero Split Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                {/* Left Column: Brand Tagline, Display Headline, Unified Search Desk */}
                <div className="lg:col-span-7 flex flex-col justify-between bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
                  <div className="space-y-3">
                    <p className="text-xs font-semibold tracking-wider text-[#0B1F3A]/70 uppercase">
                      IND TICKET · {t.tagline}
                    </p>
                    <h1
                      className="text-3xl sm:text-5xl font-bold text-[#0B1F3A] leading-tight"
                      style={{ textWrap: 'balance' }}
                    >
                      {t.heroTitle}
                    </h1>
                    <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
                      {t.heroSubtitle}
                    </p>
                  </div>

                  {/* Unified Search & Filter Controls */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-6 relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" aria-hidden="true" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={t.searchPlaceholder}
                          className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <select
                          aria-label="Filter Category"
                          value={selectedCategory}
                          onChange={(e) => setSelectedCategory(e.target.value as BookingCategoryId | 'all')}
                          className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                        >
                          <option value="all">{t.allCategories}</option>
                          {CATEGORY_LIST.filter((c) => enabledCategories[c.id]).map((c) => (
                            <option key={c.id} value={c.id}>
                              {t.categories[c.id]}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <select
                          aria-label="Sort Results"
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                          className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                        >
                          <option value="featured">Recommended</option>
                          <option value="price-asc">Price: Low to High</option>
                          <option value="price-desc">Price: High to Low</option>
                          <option value="rating">Top Rated</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-slate-600">
                      <div className="flex items-center gap-3 flex-1">
                        <label htmlFor="price-range" className="whitespace-nowrap font-medium">
                          Max Fare: <span className="tabular-nums font-bold text-[#0B1F3A]">₹{maxPriceINR.toLocaleString('en-IN')}</span>
                        </label>
                        <input
                          id="price-range"
                          type="range"
                          min={500}
                          max={30000}
                          step={500}
                          value={maxPriceINR}
                          onChange={(e) => setMaxPriceINR(Number(e.target.value))}
                          className="w-full max-w-xs accent-[#0B1F3A]"
                        />
                      </div>
                      <span className="tabular-nums font-medium text-slate-500">
                        {filteredItems.length} reference listings
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Editorial Hero Visual */}
                <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-slate-200 bg-[#0B1F3A] min-h-[280px]">
                  <img
                    src="/src/assets/images/hero_travel_india_1796633208789.jpg"
                    alt="Modern Indian terminal and express rail hub at twilight"
                    className="w-full h-full lg:h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F3A]/90 via-[#0B1F3A]/25 to-transparent flex flex-col justify-end p-6 text-white">
                    <p className="text-xs font-semibold text-[#D4AF37]">11 BOOKING CATEGORIES · 20 LANGUAGES</p>
                    <p className="text-lg font-bold mt-1">
                      Strict API Verification · Zero Fake Tickets
                    </p>
                    <p className="text-xs text-slate-200 mt-1">
                      Preview schedules, generate demo QR e-tickets, and connect authorized partners when ready.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* All 11 Category Tabs */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-6">
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-[#0B1F3A] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                  <span>{t.allCategories}</span>
                </button>
                {CATEGORY_LIST.filter((c) => enabledCategories[c.id]).map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.id];
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0B1F3A] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#D4AF37]' : 'text-[#0B1F3A]'}`} aria-hidden="true" />
                      <span>{t.categories[cat.id]}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Catalog Results Grid */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
              {filteredItems.length === 0 ? (
                <div className="border border-slate-200 rounded-xl p-10 text-center space-y-3">
                  <p className="text-base font-bold text-[#0B1F3A]">No listings match your current filters</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                      setMaxPriceINR(30000);
                    }}
                    className="px-4 py-2 text-xs font-semibold bg-[#0B1F3A] text-white rounded-lg cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredItems.map((item) => (
                    <article
                      key={item.id}
                      className="border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col hover:-translate-y-0.5 hover:shadow-md transition-all"
                    >
                      <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="font-semibold text-[#0B1F3A] uppercase">{t.categories[item.category]}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.cityOrRoute}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums font-medium text-[#0B1F3A]">★ {item.rating.toFixed(1)}</span>
                          </div>
                          <h2 className="text-base font-bold text-[#0B1F3A]">{item.title}</h2>
                          <p className="text-xs text-slate-600">{item.subtitle}</p>
                          <p className="text-xs font-mono text-slate-500 pt-1">{item.schedule}</p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-lg font-bold text-[#0B1F3A] tabular-nums">
                              ₹{item.priceINR.toLocaleString('en-IN')}
                            </p>
                            <p className="text-[11px] text-amber-800 font-medium">Demo Reference Fare</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedItem(item)}
                            className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg hover:bg-[#132F54] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {t.previewTicketBtn}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Community Reviews Strip */}
            <section className="bg-slate-50 border-t border-slate-200 py-12">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-[#0B1F3A]">Traveler Ratings &amp; Reviews</h2>
                    <p className="text-xs text-slate-600 mt-1">Verified feedback from IND TICKET accounts</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveView('account')}
                    className="text-xs font-semibold text-[#0B1F3A] hover:underline cursor-pointer"
                  >
                    Write a Review
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {reviews.slice(0, 3).map((r) => (
                    <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#0B1F3A]">{r.authorName}</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#D4AF37] tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          {r.rating}/5
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 uppercase">{r.category}</p>
                      <p className="text-sm text-slate-700 leading-relaxed">{r.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {activeView === 'account' && (
          <UserDashboard
            user={user}
            sessionToken={sessionToken}
            bookings={bookings}
            coupons={coupons}
            notifications={notifications}
            supportTickets={supportTickets}
            referrals={referrals}
            onOpenAuth={(tab = 'login') => {
              setAuthModalTab(tab);
              setAuthModalOpen(true);
            }}
            onProfileUpdated={(updated) => setUser(updated)}
            onBookingUpdated={(updated) =>
              setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)))
            }
            onTicketCreated={(ticket) => setSupportTickets((prev) => [ticket, ...prev])}
            onNotificationsRead={() =>
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
            }
            onReviewSubmitted={fetchPlatformState}
          />
        )}

        {activeView === 'admin' && (
          <AdminDashboard
            user={user}
            sessionToken={sessionToken}
            onOpenAdminAuth={() => {
              setAuthModalTab('admin');
              setAuthModalOpen(true);
            }}
            onConfigUpdated={fetchPlatformState}
          />
        )}

        {activeView === 'api-guide' && (
          <ApiIntegrationGuide providerStatus={providerStatus} />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#0B1F3A] text-white border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-300">
          <div>
            <p className="text-sm font-bold text-white">IND TICKET — {t.tagline}</p>
            <p className="mt-1">All-in-one multilingual booking platform and Android-friendly PWA.</p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => setActiveView('explore')} className="hover:text-white cursor-pointer">
              {t.navExplore}
            </button>
            <button type="button" onClick={() => setActiveView('account')} className="hover:text-white cursor-pointer">
              {t.navAccount}
            </button>
            <button type="button" onClick={() => setActiveView('admin')} className="hover:text-white cursor-pointer">
              {t.navAdmin}
            </button>
            <button type="button" onClick={() => setActiveView('api-guide')} className="hover:text-white cursor-pointer">
              {t.navApiGuide}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (Thumb-Zone Navigation, <= 15% mobile height) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4 h-14">
        {[
          { id: 'explore', label: t.navExplore, icon: Compass },
          { id: 'account', label: t.navAccount, icon: User },
          { id: 'admin', label: t.navAdmin, icon: KeyRound },
          { id: 'api-guide', label: 'APIs', icon: Ticket },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveView(tab.id as ActiveView)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
                active ? 'text-[#0B1F3A]' : 'text-slate-500'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#D4AF37]' : ''}`} aria-hidden="true" />
              <span className="truncate max-w-[72px]">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator />

      <AuthModal
        isOpen={authModalOpen}
        initialTab={authModalTab}
        preferredLanguage={language}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      <BookingPreviewModal
        item={selectedItem}
        user={user}
        sessionToken={sessionToken}
        commissionPercent={selectedItem ? commissionByCategory[selectedItem.category] ?? 5 : 5}
        coupons={coupons}
        demoTicketWarning={t.demoTicketWarning}
        onClose={() => setSelectedItem(null)}
        onRequireAuth={() => {
          setSelectedItem(null);
          setAuthModalTab('login');
          setAuthModalOpen(true);
        }}
        onBookingCreated={(b) => setBookings((prev) => [b, ...prev])}
      />
    </div>
  );
}
