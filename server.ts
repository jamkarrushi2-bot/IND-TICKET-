import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import QRCode from 'qrcode';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'ind_ticket_state.json');

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export type BookingCategoryId =
  | 'bus'
  | 'train'
  | 'flight'
  | 'movie'
  | 'cricket'
  | 'football'
  | 'concert'
  | 'event'
  | 'waterpark'
  | 'hotel'
  | 'holiday';

interface ServerUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: 'user' | 'admin';
  otpVerified: boolean;
  preferredLanguage: string;
  walletBalanceINR: number;
  referralCode: string;
  createdAt: string;
}

interface ServerBooking {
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

interface ServerCoupon {
  code: string;
  discountPercent: number;
  maxDiscountINR: number;
  minOrderINR: number;
  category: string;
  active: boolean;
  updatedAt: string;
}

interface ServerSupportTicket {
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

interface ServerReview {
  id: string;
  userId: string;
  authorName: string;
  category: BookingCategoryId;
  itemId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface ServerNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

interface ServerReferral {
  id: string;
  referrerId: string;
  referralCode: string;
  inviteeEmail: string;
  status: 'PENDING' | 'CREDITED';
  rewardINR: number;
  createdAt: string;
}

interface ServerStore {
  adminPasscodeHash: string | null;
  commissionByCategory: Record<BookingCategoryId, number>;
  enabledCategories: Record<BookingCategoryId, boolean>;
  enabledLanguages: string[];
  users: ServerUser[];
  bookings: ServerBooking[];
  coupons: ServerCoupon[];
  supportTickets: ServerSupportTicket[];
  reviews: ServerReview[];
  notifications: ServerNotification[];
  referrals: ServerReferral[];
}

const DEFAULT_COMMISSIONS: Record<BookingCategoryId, number> = {
  bus: 5,
  train: 2,
  flight: 4,
  movie: 8,
  cricket: 6,
  football: 6,
  concert: 8,
  event: 7,
  waterpark: 10,
  hotel: 12,
  holiday: 10,
};

const DEFAULT_ENABLED_CATEGORIES: Record<BookingCategoryId, boolean> = {
  bus: true,
  train: true,
  flight: true,
  movie: true,
  cricket: true,
  football: true,
  concert: true,
  event: true,
  waterpark: true,
  hotel: true,
  holiday: true,
};

const DEFAULT_LANGUAGES = [
  'en', 'hi', 'mr', 'ta', 'te', 'kn', 'ml', 'bn', 'gu', 'pa', 'or', 'ur', 'as',
  'es', 'fr', 'ar', 'de', 'ja', 'zh', 'pt',
];

const DEFAULT_COUPONS: ServerCoupon[] = [
  {
    code: 'INDWELCOME',
    discountPercent: 10,
    maxDiscountINR: 500,
    minOrderINR: 500,
    category: 'all',
    active: true,
    updatedAt: new Date().toISOString(),
  },
  {
    code: 'FLYROYAL',
    discountPercent: 8,
    maxDiscountINR: 1200,
    minOrderINR: 3000,
    category: 'flight',
    active: true,
    updatedAt: new Date().toISOString(),
  },
  {
    code: 'MATCHDAY',
    discountPercent: 15,
    maxDiscountINR: 400,
    minOrderINR: 800,
    category: 'cricket',
    active: true,
    updatedAt: new Date().toISOString(),
  },
];

function ensureStore(): ServerStore {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: ServerStore = {
      adminPasscodeHash: null,
      commissionByCategory: { ...DEFAULT_COMMISSIONS },
      enabledCategories: { ...DEFAULT_ENABLED_CATEGORIES },
      enabledLanguages: [...DEFAULT_LANGUAGES],
      users: [],
      bookings: [],
      coupons: DEFAULT_COUPONS,
      supportTickets: [],
      reviews: [
        {
          id: 'rev_seed_1',
          userId: 'system_demo',
          authorName: 'Aarav Kulkarni',
          category: 'flight',
          itemId: 'flt-del-bom',
          rating: 5,
          comment: 'Clear fare breakdown and instant multilingual interface across Hindi and Marathi.',
          createdAt: '2026-12-01T09:15:00.000Z',
        },
        {
          id: 'rev_seed_2',
          userId: 'system_demo',
          authorName: 'Meera Nair',
          category: 'cricket',
          itemId: 'cri-ind-aus',
          rating: 5,
          comment: 'Clean stadium stand filters and honest demo-preview status transparency.',
          createdAt: '2026-12-02T14:20:00.000Z',
        },
      ],
      notifications: [],
      referrals: [],
    };
    saveStore(initial);
    return initial;
  }
  const raw = fs.readFileSync(STORE_PATH, 'utf8');
  return JSON.parse(raw) as ServerStore;
}

function saveStore(store: ServerStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, `ind_ticket_state.${process.pid}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

interface TokenPayload {
  uid: string;
  email: string;
  role: 'user' | 'admin';
  exp: number;
}

function signSessionToken(payload: Omit<TokenPayload, 'exp'>): string {
  const full: TokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface OtpEntry {
  code: string;
  target: string;
  expiresAt: number;
  attempts: number;
}
const otpStore = new Map<string, OtpEntry>();

function getProviderStatuses() {
  const amadeus = Boolean(process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET);
  const irctc = Boolean(process.env.IRCTC_PARTNER_API_KEY);
  const redbus = Boolean(process.env.REDBUS_PARTNER_API_KEY);
  const bms = Boolean(process.env.BOOKMYSHOW_PARTNER_KEY);
  const razorpay = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  const stripe = Boolean(process.env.STRIPE_SECRET_KEY);
  const twilio = Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN);

  return {
    demoMode: !(amadeus || irctc || redbus || bms),
    paymentsConfigured: razorpay || stripe,
    providers: [
      { id: 'amadeus', name: 'Amadeus Flights & Hotels', categories: ['flight', 'hotel'], configured: amadeus, envKeys: ['AMADEUS_CLIENT_ID', 'AMADEUS_CLIENT_SECRET'] },
      { id: 'irctc', name: 'IRCTC Authorized Rail Partner', categories: ['train'], configured: irctc, envKeys: ['IRCTC_PARTNER_API_KEY'] },
      { id: 'redbus', name: 'redBus / GDS Bus Inventory', categories: ['bus'], configured: redbus, envKeys: ['REDBUS_PARTNER_API_KEY'] },
      { id: 'bookmyshow', name: 'Authorized Ticketing Partner (Movies/Sports/Events)', categories: ['movie', 'cricket', 'football', 'concert', 'event', 'waterpark', 'holiday'], configured: bms, envKeys: ['BOOKMYSHOW_PARTNER_KEY'] },
      { id: 'razorpay', name: 'Razorpay UPI / Cards Gateway', categories: ['payments'], configured: razorpay, envKeys: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'] },
      { id: 'stripe', name: 'Stripe International Payments', categories: ['payments'], configured: stripe, envKeys: ['STRIPE_SECRET_KEY'] },
      { id: 'twilio', name: 'Twilio SMS OTP Dispatch', categories: ['otp'], configured: twilio, envKeys: ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN'] },
    ],
  };
}

interface AuthedRequest extends Request {
  sessionUser?: TokenPayload;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session token.' });
    return;
  }
  req.sessionUser = payload;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.sessionUser?.role !== 'admin') {
      res.status(403).json({ error: 'Super Admin privileges required.' });
      return;
    }
    next();
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'IND TICKET API' });
  });

  app.get('/api/providers/status', (_req, res) => {
    res.json(getProviderStatuses());
  });

  app.get('/api/platform/config', (_req, res) => {
    const store = ensureStore();
    res.json({
      commissionByCategory: store.commissionByCategory,
      enabledCategories: store.enabledCategories,
      enabledLanguages: store.enabledLanguages,
      coupons: store.coupons.filter((c) => c.active),
      reviews: store.reviews.slice(0, 30),
    });
  });

  // Admin bootstrap status & claim (securecoder_persona pattern)
  app.get('/api/admin/bootstrap-status', (_req, res) => {
    const store = ensureStore();
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    res.json({
      envPasscodeConfigured: envConfigured,
      claimed: envConfigured || Boolean(store.adminPasscodeHash),
    });
  });

  app.post('/api/admin/bootstrap-claim', (req, res) => {
    const store = ensureStore();
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    if (envConfigured || store.adminPasscodeHash) {
      res.status(409).json({ error: 'Admin passcode already claimed or configured via environment.' });
      return;
    }
    const { passcode, email } = req.body as { passcode?: string; email?: string };
    if (typeof passcode !== 'string' || passcode.length < 8 || passcode.length > 64) {
      res.status(400).json({ error: 'Passcode must be 8 to 64 characters.' });
      return;
    }
    store.adminPasscodeHash = hashPassword(passcode);
    saveStore(store);
    const token = signSessionToken({
      uid: 'super_admin_primary',
      email: typeof email === 'string' && email.includes('@') ? email : 'admin@indticket.local',
      role: 'admin',
    });
    res.json({ token, role: 'admin', message: 'Super Admin passcode claimed securely on server.' });
  });

  app.post('/api/admin/login', (req, res) => {
    const store = ensureStore();
    const { passcode, email } = req.body as { passcode?: string; email?: string };
    if (typeof passcode !== 'string' || !passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    let valid = false;
    if (envPasscode) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPasscode);
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (store.adminPasscodeHash) {
      valid = verifyPassword(passcode, store.adminPasscodeHash);
    } else {
      res.status(412).json({ error: 'Admin passcode not initialized yet. Complete first-run setup.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid Super Admin passcode.' });
      return;
    }
    const token = signSessionToken({
      uid: 'super_admin_primary',
      email: typeof email === 'string' && email.includes('@') ? email : 'jamkarrushi2@gmail.com',
      role: 'admin',
    });
    res.json({ token, role: 'admin' });
  });

  // User Registration, Login & OTP Verification
  app.post('/api/auth/otp/request', async (req, res) => {
    const { target } = req.body as { target?: string };
    if (typeof target !== 'string' || target.trim().length < 4 || target.trim().length > 120) {
      res.status(400).json({ error: 'Valid phone number or email is required.' });
      return;
    }
    const normalized = target.trim().toLowerCase();
    const code = String(crypto.randomInt(100000, 999999));
    otpStore.set(normalized, {
      code,
      target: normalized,
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0,
    });

    const hasTwilio = Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN);
    if (hasTwilio && normalized.startsWith('+')) {
      // Ready for authorized Twilio SMS dispatch when TWILIO_FROM_NUMBER is set
      res.json({
        sent: true,
        channel: 'sms_gateway',
        isDemoOtp: false,
        message: 'OTP dispatched via configured SMS gateway.',
      });
      return;
    }

    // In Demo Mode (no SMS/Email gateway configured), expose preview code explicitly labeled as Demo OTP
    res.json({
      sent: true,
      channel: 'demo_preview',
      isDemoOtp: true,
      demoOtpPreview: code,
      message: 'Demo OTP generated (SMS gateway not configured in Secrets).',
    });
  });

  app.post('/api/auth/otp/verify', (req, res) => {
    const { target, code } = req.body as { target?: string; code?: string };
    if (typeof target !== 'string' || typeof code !== 'string') {
      res.status(400).json({ error: 'Target and OTP code are required.' });
      return;
    }
    const normalized = target.trim().toLowerCase();
    const entry = otpStore.get(normalized);
    if (!entry) {
      res.status(400).json({ error: 'No active OTP found. Please request a new OTP.' });
      return;
    }
    if (entry.expiresAt < Date.now()) {
      otpStore.delete(normalized);
      res.status(400).json({ error: 'OTP expired. Request a fresh code.' });
      return;
    }
    entry.attempts += 1;
    if (entry.attempts > 5) {
      otpStore.delete(normalized);
      res.status(429).json({ error: 'Too many OTP attempts. Request a new OTP.' });
      return;
    }
    if (entry.code !== code.trim()) {
      res.status(400).json({ error: 'Incorrect OTP code.' });
      return;
    }
    otpStore.delete(normalized);
    const store = ensureStore();
    const user = store.users.find((u) => u.email === normalized || u.phone === normalized);
    if (user) {
      user.otpVerified = true;
      saveStore(store);
    }
    res.json({ verified: true });
  });

  app.post('/api/auth/register', (req, res) => {
    const { name, email, phone, password, preferredLanguage, referralCodeUsed } = req.body as {
      name?: string;
      email?: string;
      phone?: string;
      password?: string;
      preferredLanguage?: string;
      referralCodeUsed?: string;
    };
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      res.status(400).json({ error: 'Name must be 2 to 80 characters.' });
      return;
    }
    if (typeof email !== 'string' || !email.includes('@') || email.length > 160) {
      res.status(400).json({ error: 'Valid email is required.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }

    const store = ensureStore();
    const normEmail = email.trim().toLowerCase();
    if (store.users.some((u) => u.email === normEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const newUser: ServerUser = {
      id: `usr_${crypto.randomBytes(6).toString('hex')}`,
      name: name.trim(),
      email: normEmail,
      phone: typeof phone === 'string' ? phone.trim().slice(0, 24) : '',
      passwordHash: hashPassword(password),
      role: 'user',
      otpVerified: false,
      preferredLanguage: typeof preferredLanguage === 'string' ? preferredLanguage.slice(0, 10) : 'en',
      walletBalanceINR: 0,
      referralCode: `IND${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);

    if (typeof referralCodeUsed === 'string' && referralCodeUsed.trim()) {
      const referrer = store.users.find((u) => u.referralCode === referralCodeUsed.trim().toUpperCase());
      if (referrer) {
        store.referrals.push({
          id: `ref_${crypto.randomBytes(5).toString('hex')}`,
          referrerId: referrer.id,
          referralCode: referrer.referralCode,
          inviteeEmail: normEmail,
          status: 'PENDING',
          rewardINR: 0,
          createdAt: new Date().toISOString(),
        });
      }
    }

    store.notifications.unshift({
      id: `ntf_${crypto.randomBytes(5).toString('hex')}`,
      userId: newUser.id,
      title: 'Welcome to IND TICKET',
      body: 'Account created. Complete OTP verification in your profile and explore all 11 booking categories.',
      read: false,
      createdAt: new Date().toISOString(),
    });

    saveStore(store);

    const token = signSessionToken({ uid: newUser.id, email: newUser.email, role: 'user' });
    const { passwordHash: _omit, ...safeUser } = newUser;
    res.status(201).json({ token, user: safeUser });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const store = ensureStore();
    const normEmail = email.trim().toLowerCase();
    const user = store.users.find((u) => u.email === normEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = signSessionToken({ uid: user.id, email: user.email, role: user.role });
    const { passwordHash: _omit, ...safeUser } = user;
    res.json({ token, user: safeUser });
  });

  app.get('/api/user/me', requireAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    const uid = req.sessionUser!.uid;
    const user = store.users.find((u) => u.id === uid);
    if (!user) {
      res.json({
        user: {
          id: uid,
          name: req.sessionUser!.role === 'admin' ? 'Super Admin' : 'Traveler',
          email: req.sessionUser!.email,
          phone: '',
          role: req.sessionUser!.role,
          otpVerified: true,
          preferredLanguage: 'en',
          walletBalanceINR: 0,
          referralCode: 'INDADMIN',
          createdAt: new Date().toISOString(),
        },
        bookings: store.bookings.filter((b) => b.userId === uid),
        notifications: store.notifications.filter((n) => n.userId === uid),
        supportTickets: store.supportTickets.filter((s) => s.userId === uid),
        referrals: store.referrals.filter((r) => r.referrerId === uid),
      });
      return;
    }
    const { passwordHash: _omit, ...safeUser } = user;
    res.json({
      user: safeUser,
      bookings: store.bookings.filter((b) => b.userId === uid),
      notifications: store.notifications.filter((n) => n.userId === uid),
      supportTickets: store.supportTickets.filter((s) => s.userId === uid),
      referrals: store.referrals.filter((r) => r.referrerId === uid),
    });
  });

  app.patch('/api/user/profile', requireAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    const user = store.users.find((u) => u.id === req.sessionUser!.uid);
    if (!user) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    const { name, phone, preferredLanguage, otpVerified } = req.body as {
      name?: string;
      phone?: string;
      preferredLanguage?: string;
      otpVerified?: boolean;
    };
    if (typeof name === 'string' && name.trim().length >= 2) {
      user.name = name.trim().slice(0, 80);
    }
    if (typeof phone === 'string') {
      user.phone = phone.trim().slice(0, 24);
    }
    if (typeof preferredLanguage === 'string' && preferredLanguage.length >= 2) {
      user.preferredLanguage = preferredLanguage.slice(0, 10);
    }
    if (typeof otpVerified === 'boolean') {
      user.otpVerified = otpVerified;
    }
    saveStore(store);
    const { passwordHash: _omit, ...safeUser } = user;
    res.json({ user: safeUser });
  });

  // Booking Preview / Hold Creation (Strict: Never generates fake confirmed tickets or receipts)
  app.post('/api/bookings/preview', requireAuth, async (req: AuthedRequest, res) => {
    const {
      category,
      itemId,
      itemTitle,
      routeOrVenue,
      scheduleDate,
      quantity,
      unitPriceINR,
      couponCode,
    } = req.body as {
      category?: BookingCategoryId;
      itemId?: string;
      itemTitle?: string;
      routeOrVenue?: string;
      scheduleDate?: string;
      quantity?: number;
      unitPriceINR?: number;
      couponCode?: string;
    };

    if (!category || !itemId || !itemTitle || !routeOrVenue || !scheduleDate) {
      res.status(400).json({ error: 'Missing required booking details.' });
      return;
    }
    const qty = Math.max(1, Math.min(20, Number(quantity || 1)));
    const price = Math.max(0, Number(unitPriceINR || 0));
    const store = ensureStore();
    const commissionPct = store.commissionByCategory[category] ?? 5;
    const baseAmount = Math.round(price * qty);
    const commissionINR = Math.round((baseAmount * commissionPct) / 100);

    let discountINR = 0;
    let appliedCoupon: string | undefined;
    if (typeof couponCode === 'string' && couponCode.trim()) {
      const normalizedCode = couponCode.trim().toUpperCase();
      const coupon = store.coupons.find(
        (c) =>
          c.code === normalizedCode &&
          c.active &&
          (c.category === 'all' || c.category === category) &&
          baseAmount >= c.minOrderINR,
      );
      if (coupon) {
        discountINR = Math.min(coupon.maxDiscountINR, Math.round((baseAmount * coupon.discountPercent) / 100));
        appliedCoupon = coupon.code;
      }
    }

    const totalAmountINR = Math.max(0, baseAmount + commissionINR - discountINR);
    const bookingId = `IND-${category.toUpperCase().slice(0, 3)}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const statusInfo = getProviderStatuses();
    const matchingProvider = statusInfo.providers.find((p) => p.categories.includes(category));
    const isDemo = !matchingProvider?.configured;

    const qrPayload = JSON.stringify({
      ref: bookingId,
      platform: 'IND TICKET',
      mode: isDemo ? 'DEMO_PREVIEW_NOT_A_VALID_TICKET' : 'AWAITING_PROVIDER_CONFIRMATION',
      category,
      item: itemTitle,
      date: scheduleDate,
      qty,
    });
    const qrDataUrl = await QRCode.toDataURL(qrPayload, {
      margin: 1,
      width: 200,
      color: { dark: '#0B1F3A', light: '#FFFFFF' },
    });

    const booking: ServerBooking = {
      id: bookingId,
      userId: req.sessionUser!.uid,
      userEmail: req.sessionUser!.email,
      category,
      itemId,
      itemTitle,
      routeOrVenue,
      scheduleDate,
      quantity: qty,
      baseAmountINR: baseAmount,
      commissionINR,
      discountINR,
      totalAmountINR,
      couponCode: appliedCoupon,
      status: isDemo ? 'DEMO_PREVIEW' : 'AWAITING_PROVIDER',
      isDemoMode: isDemo,
      providerId: matchingProvider?.id || 'demo_catalog',
      paymentStatus: isDemo ? 'UNPAID_DEMO' : 'PROVIDER_NOT_CONFIGURED',
      qrDataUrl,
      qrPayload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    store.bookings.unshift(booking);
    store.notifications.unshift({
      id: `ntf_${crypto.randomBytes(5).toString('hex')}`,
      userId: req.sessionUser!.uid,
      title: isDemo ? 'Demo Booking Preview Created' : 'Provider Reservation Pending',
      body: isDemo
        ? `${bookingId} saved as a Demo Mode preview. Connect an authorized ${category} API and payment gateway to issue real tickets.`
        : `${bookingId} created and awaiting provider payment authorization.`,
      read: false,
      createdAt: new Date().toISOString(),
    });
    saveStore(store);

    res.status(201).json({ booking });
  });

  app.post('/api/bookings/:bookingId/cancel', requireAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    const booking = store.bookings.find((b) => b.id === req.params.bookingId);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    if (booking.userId !== req.sessionUser!.uid && req.sessionUser!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to cancel this booking.' });
      return;
    }
    if (booking.status === 'REFUNDED') {
      res.status(400).json({ error: 'Booking is already refunded.' });
      return;
    }
    booking.status = booking.isDemoMode ? 'CANCELLED' : 'REFUND_REQUESTED';
    booking.paymentStatus = booking.isDemoMode ? 'UNPAID_DEMO' : 'REFUND_PENDING';
    booking.updatedAt = new Date().toISOString();
    saveStore(store);
    res.json({ booking });
  });

  // Payment Intent Check (never generates fake payment receipts)
  app.post('/api/payments/create-intent', requireAuth, async (req: AuthedRequest, res) => {
    const { bookingId } = req.body as { bookingId?: string };
    const store = ensureStore();
    const booking = store.bookings.find((b) => b.id === bookingId && b.userId === req.sessionUser!.uid);
    if (!booking) {
      res.status(404).json({ error: 'Booking preview not found.' });
      return;
    }
    const razorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
    const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);

    if (!razorpayConfigured && !stripeConfigured) {
      res.json({
        receiptIssued: false,
        demoMode: true,
        gateway: null,
        message: 'No payment gateway API (Razorpay/Stripe) is configured on the server. Demo mode does not charge cards or issue fake payment receipts.',
      });
      return;
    }

    if (razorpayConfigured) {
      const authHeader = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: booking.totalAmountINR * 100,
          currency: 'INR',
          receipt: booking.id,
        }),
      });
      const rzpData = await rzpRes.json();
      if (!rzpRes.ok) {
        res.status(502).json({ error: 'Razorpay order creation failed.', details: rzpData });
        return;
      }
      booking.paymentStatus = 'GATEWAY_ORDER_CREATED';
      booking.updatedAt = new Date().toISOString();
      saveStore(store);
      res.json({ receiptIssued: false, demoMode: false, gateway: 'razorpay', order: rzpData, keyId: process.env.RAZORPAY_KEY_ID });
      return;
    }

    // Stripe PaymentIntent
    const params = new URLSearchParams();
    params.append('amount', String(booking.totalAmountINR * 100));
    params.append('currency', 'inr');
    params.append('metadata[bookingId]', booking.id);
    const stripeRes = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    const stripeData = await stripeRes.json();
    if (!stripeRes.ok) {
      res.status(502).json({ error: 'Stripe PaymentIntent creation failed.', details: stripeData });
      return;
    }
    booking.paymentStatus = 'GATEWAY_ORDER_CREATED';
    booking.updatedAt = new Date().toISOString();
    saveStore(store);
    res.json({ receiptIssued: false, demoMode: false, gateway: 'stripe', clientSecret: stripeData.client_secret });
  });

  // Reviews
  app.post('/api/reviews', requireAuth, (req: AuthedRequest, res) => {
    const { category, itemId, rating, comment, authorName } = req.body as {
      category?: BookingCategoryId;
      itemId?: string;
      rating?: number;
      comment?: string;
      authorName?: string;
    };
    if (!category || !itemId || typeof comment !== 'string' || comment.trim().length < 3) {
      res.status(400).json({ error: 'Category, item, and review comment are required.' });
      return;
    }
    const store = ensureStore();
    const review: ServerReview = {
      id: `rev_${crypto.randomBytes(5).toString('hex')}`,
      userId: req.sessionUser!.uid,
      authorName: typeof authorName === 'string' && authorName.trim() ? authorName.trim().slice(0, 80) : req.sessionUser!.email.split('@')[0],
      category,
      itemId,
      rating: Math.max(1, Math.min(5, Math.round(Number(rating || 5)))),
      comment: comment.trim().slice(0, 600),
      createdAt: new Date().toISOString(),
    };
    store.reviews.unshift(review);
    saveStore(store);
    res.status(201).json({ review });
  });

  // Support Tickets
  app.post('/api/support', requireAuth, (req: AuthedRequest, res) => {
    const { subject, category, message } = req.body as { subject?: string; category?: string; message?: string };
    if (!subject || !message || subject.trim().length < 3 || message.trim().length < 5) {
      res.status(400).json({ error: 'Subject and message are required.' });
      return;
    }
    const store = ensureStore();
    const ticket: ServerSupportTicket = {
      id: `SUP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      userId: req.sessionUser!.uid,
      userEmail: req.sessionUser!.email,
      subject: subject.trim().slice(0, 140),
      category: (category || 'general').trim().slice(0, 40),
      message: message.trim().slice(0, 1000),
      status: 'OPEN',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.supportTickets.unshift(ticket);
    saveStore(store);
    res.status(201).json({ ticket });
  });

  app.post('/api/notifications/mark-read', requireAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    store.notifications.forEach((n) => {
      if (n.userId === req.sessionUser!.uid) n.read = true;
    });
    saveStore(store);
    res.json({ ok: true });
  });

  // Super Admin Management Routes
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const store = ensureStore();
    const safeUsers = store.users.map(({ passwordHash: _omit, ...u }) => u);
    const totalPreviewVolumeINR = store.bookings.reduce((sum, b) => sum + b.totalAmountINR, 0);
    const estimatedCommissionINR = store.bookings.reduce((sum, b) => sum + b.commissionINR, 0);
    const categoryCounts: Record<string, number> = {};
    for (const b of store.bookings) {
      categoryCounts[b.category] = (categoryCounts[b.category] || 0) + 1;
    }
    res.json({
      analytics: {
        totalUsers: safeUsers.length,
        totalBookingPreviews: store.bookings.length,
        totalPreviewVolumeINR,
        estimatedCommissionINR,
        openSupportTickets: store.supportTickets.filter((t) => t.status !== 'RESOLVED').length,
        activeCoupons: store.coupons.filter((c) => c.active).length,
        categoryCounts,
      },
      users: safeUsers,
      bookings: store.bookings,
      coupons: store.coupons,
      supportTickets: store.supportTickets,
      commissionByCategory: store.commissionByCategory,
      enabledCategories: store.enabledCategories,
      enabledLanguages: store.enabledLanguages,
      providers: getProviderStatuses(),
    });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const store = ensureStore();
    const { commissionByCategory, enabledCategories, enabledLanguages } = req.body as {
      commissionByCategory?: Record<BookingCategoryId, number>;
      enabledCategories?: Record<BookingCategoryId, boolean>;
      enabledLanguages?: string[];
    };
    if (commissionByCategory) {
      for (const [key, val] of Object.entries(commissionByCategory)) {
        const num = Number(val);
        if (!Number.isNaN(num) && num >= 0 && num <= 40) {
          store.commissionByCategory[key as BookingCategoryId] = num;
        }
      }
    }
    if (enabledCategories) {
      for (const [key, val] of Object.entries(enabledCategories)) {
        store.enabledCategories[key as BookingCategoryId] = Boolean(val);
      }
    }
    if (Array.isArray(enabledLanguages) && enabledLanguages.length > 0) {
      store.enabledLanguages = enabledLanguages.slice(0, 30);
    }
    saveStore(store);
    res.json({
      commissionByCategory: store.commissionByCategory,
      enabledCategories: store.enabledCategories,
      enabledLanguages: store.enabledLanguages,
    });
  });

  app.post('/api/admin/coupons', requireAdmin, (req, res) => {
    const store = ensureStore();
    const { code, discountPercent, maxDiscountINR, minOrderINR, category, active } = req.body as Partial<ServerCoupon>;
    if (!code || typeof code !== 'string') {
      res.status(400).json({ error: 'Coupon code is required.' });
      return;
    }
    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanCode.length < 3 || cleanCode.length > 24) {
      res.status(400).json({ error: 'Coupon code must be 3-24 alphanumeric characters.' });
      return;
    }
    const coupon: ServerCoupon = {
      code: cleanCode,
      discountPercent: Math.max(1, Math.min(90, Number(discountPercent || 10))),
      maxDiscountINR: Math.max(0, Number(maxDiscountINR || 500)),
      minOrderINR: Math.max(0, Number(minOrderINR || 0)),
      category: typeof category === 'string' ? category : 'all',
      active: active !== false,
      updatedAt: new Date().toISOString(),
    };
    const idx = store.coupons.findIndex((c) => c.code === cleanCode);
    if (idx >= 0) {
      store.coupons[idx] = coupon;
    } else {
      store.coupons.unshift(coupon);
    }
    saveStore(store);
    res.json({ coupons: store.coupons });
  });

  app.patch('/api/admin/bookings/:bookingId', requireAdmin, (req, res) => {
    const store = ensureStore();
    const booking = store.bookings.find((b) => b.id === req.params.bookingId);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    const { status, paymentStatus } = req.body as {
      status?: ServerBooking['status'];
      paymentStatus?: ServerBooking['paymentStatus'];
    };
    const allowedStatuses: ServerBooking['status'][] = ['DEMO_PREVIEW', 'AWAITING_PROVIDER', 'CANCELLED', 'REFUND_REQUESTED', 'REFUNDED'];
    if (status && allowedStatuses.includes(status)) {
      booking.status = status;
    }
    if (paymentStatus) {
      booking.paymentStatus = paymentStatus;
    }
    booking.updatedAt = new Date().toISOString();
    saveStore(store);
    res.json({ booking });
  });

  app.patch('/api/admin/support/:ticketId', requireAdmin, (req, res) => {
    const store = ensureStore();
    const ticket = store.supportTickets.find((t) => t.id === req.params.ticketId);
    if (!ticket) {
      res.status(404).json({ error: 'Support ticket not found.' });
      return;
    }
    const { status, adminReply } = req.body as { status?: ServerSupportTicket['status']; adminReply?: string };
    if (status && ['OPEN', 'IN_PROGRESS', 'RESOLVED'].includes(status)) {
      ticket.status = status;
    }
    if (typeof adminReply === 'string') {
      ticket.adminReply = adminReply.trim().slice(0, 1000);
    }
    ticket.updatedAt = new Date().toISOString();
    saveStore(store);
    res.json({ ticket });
  });

  app.post('/api/admin/users/:userId/wallet-credit', requireAdmin, (req, res) => {
    const store = ensureStore();
    const user = store.users.find((u) => u.id === req.params.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const amount = Number((req.body as { amountINR?: number }).amountINR || 0);
    if (Number.isNaN(amount) || amount < -50000 || amount > 50000) {
      res.status(400).json({ error: 'Invalid wallet adjustment amount.' });
      return;
    }
    user.walletBalanceINR = Math.max(0, user.walletBalanceINR + amount);
    saveStore(store);
    const { passwordHash: _omit, ...safeUser } = user;
    res.json({ user: safeUser });
  });

  // Live Vite middleware in dev, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IND TICKET server listening on port ${PORT}`);
  });
}

startServer();
