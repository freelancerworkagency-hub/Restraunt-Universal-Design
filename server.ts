import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  BillPayment,
  CategoryRecord,
  CrmCustomerProfile,
  CrmFollowUpStatus,
  DietaryType,
  DishRecipe,
  MenuItem,
  Order,
  OrderStatus,
  PaymentMethod,
  PromoRecord,
} from './src/types.ts';
import {
  computeOrderQuote,
  createOrder,
  DINING_INSTANT_DISCOUNT_PERCENT,
  escapeCsvCell,
  filterMenu,
  getCategories,
  getCrmOverview,
  getPartnerAnalytics,
  getRestaurantInfo,
  getStore,
  GOLD_DISCOUNT_PERCENT,
  hashPassword,
  isSeedMenuItemId,
  normalizeCustomerKey,
  updateOrderStatus,
  updateStore,
  verifyPasswordHash,
} from './server/store.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const partnerSessions = new Map<string, number>();

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
  'rejected',
];

const VALID_PAYMENT_METHODS: PaymentMethod[] = ['upi', 'card', 'cod'];
const VALID_RESERVATION_STATUSES = ['Confirmed', 'Seated', 'Cancelled'] as const;
const VALID_DIETS: DietaryType[] = ['veg', 'non-veg', 'egg'];
const ALLOWED_DELIVERY_TAGS = new Set([
  'Leave at door',
  'Call on arrival',
  'Avoid ringing bell',
  'Extra chutney & tissue',
  'No cutlery',
]);
const UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');
const FOOD_IMAGES_DIR = path.resolve(process.cwd(), 'src', 'assets', 'images');
const VALID_FOLLOW_UP_STATUSES: CrmFollowUpStatus[] = ['none', 'pending', 'contacted', 'resolved'];

function isSafeImageUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/images/') && !url.includes('..')) return true;
  if (url.startsWith('/uploads/') && !url.includes('..')) return true;
  if (/^https:\/\//i.test(url)) return true;
  return false;
}

function sanitizeTags(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input) {
    const clean = cleanString(raw, 24);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= 6) break;
  }
  return out;
}

function sanitizeRecipe(input: unknown): DishRecipe | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const raw = input as Record<string, unknown>;
  const difficulty =
    raw.difficulty === 'Easy' || raw.difficulty === 'Medium' || raw.difficulty === 'Chef'
      ? raw.difficulty
      : 'Medium';
  const ingredients = Array.isArray(raw.ingredients)
    ? raw.ingredients.map((i) => cleanString(i, 120)).filter(Boolean).slice(0, 30)
    : [];
  const steps = Array.isArray(raw.steps)
    ? raw.steps.map((s) => cleanString(s, 360)).filter(Boolean).slice(0, 20)
    : [];
  return {
    origin: cleanString(raw.origin, 60) || 'House Kitchen',
    servings: cleanString(raw.servings, 30) || '2',
    prepMins: Math.max(0, Math.min(240, Math.round(Number(raw.prepMins) || 15))),
    cookMins: Math.max(0, Math.min(360, Math.round(Number(raw.cookMins) || 20))),
    difficulty,
    ingredients,
    steps,
    chefTip: cleanString(raw.chefTip, 260) || '',
  };
}

function verifyImageMagicBytes(buf: Buffer, mimeExt: 'png' | 'jpg' | 'webp'): boolean {
  if (buf.length < 12) return false;
  if (mimeExt === 'png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeExt === 'jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeExt === 'webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function getDefaultCategoryImage(categoryId: string): string {
  const cat = getStore().categories.find((c) => c.id === categoryId || c.name === categoryId);
  return cat?.image || '/src/assets/images/dish_dal_makhani_1798561610121.jpg';
}

const orderStreams = new Map<string, Set<Response>>();

function maskOrderForPublic(order: Order): Order {
  const digits = order.customerPhone.replace(/\D/g, '');
  const maskedPhone = digits.length >= 4 ? `••••••${digits.slice(-4)}` : '••••';
  return { ...order, customerPhone: maskedPhone };
}

function broadcastOrderUpdate(order: Order): void {
  const key = order.id.toUpperCase();
  const listeners = orderStreams.get(key);
  if (!listeners || listeners.size === 0) return;
  const payload = `data: ${JSON.stringify({ order: maskOrderForPublic(order) })}\n\n`;
  for (const client of listeners) {
    try {
      client.write(payload);
    } catch {
      listeners.delete(client);
    }
  }
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function getAuthToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  const expiry = partnerSessions.get(token);
  if (!expiry) return false;
  if (Date.now() > expiry) {
    partnerSessions.delete(token);
    return false;
  }
  return true;
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function isPartnerConfigured(): { configured: boolean; envOverride: boolean } {
  const envPasscode = (process.env.PARTNER_PASSCODE || '').trim();
  if (envPasscode.length > 0) {
    return { configured: true, envOverride: true };
  }
  const saved = getStore().partnerAuth;
  return { configured: Boolean(saved && saved.hash && saved.salt), envOverride: false };
}

function requirePartnerAuth(req: Request, res: Response, next: NextFunction): void {
  const token = getAuthToken(req);
  if (!isTokenValid(token)) {
    res.status(401).json({ error: 'Partner sign-in required.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/uploads', express.static(UPLOADS_DIR, { fallthrough: true, maxAge: '7d' }));
  app.use(express.json({ limit: '100kb' }));

  // ---------- Public Storefront APIs ----------

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'restaurant-showcase' });
  });

  app.get('/api/restaurant', (_req, res) => {
    res.json(getRestaurantInfo());
  });

  app.get('/api/promos', (_req, res) => {
    res.json({ promos: getStore().promos.filter((p) => p.active) });
  });

  app.get('/api/categories', (_req, res) => {
    res.json({ categories: getCategories() });
  });

  app.get('/api/menu', (req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const diet = typeof req.query.diet === 'string' ? req.query.diet : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : undefined;
    res.json({ items: filterMenu({ category, diet, search, sort }) });
  });

  app.post('/api/cart/quote', (req, res) => {
    const { items, promoCode, fulfillmentType, tip, goldMember } = req.body || {};
    const resolvedFulfillment =
      fulfillmentType === 'takeaway' || fulfillmentType === 'dine_in'
        ? fulfillmentType
        : 'delivery';
    const result = computeOrderQuote({
      items,
      promoCode: typeof promoCode === 'string' ? promoCode : undefined,
      fulfillmentType: resolvedFulfillment,
      tip: typeof tip === 'number' ? tip : undefined,
      goldMember: Boolean(goldMember),
    });
    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json(result.quote);
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body || {};
    const customerName = cleanString(body.customerName, 80);
    const customerPhone = cleanString(body.customerPhone, 20).replace(/[^\d+\s-]/g, '');
    const fulfillmentType =
      body.fulfillmentType === 'takeaway' || body.fulfillmentType === 'dine_in'
        ? body.fulfillmentType
        : 'delivery';
    const tableNumber = cleanString(body.tableNumber, 24).replace(/[^a-zA-Z0-9\s-]/g, '').trim();
    const address = cleanString(body.address, 240);
    const landmark = cleanString(body.landmark, 120);
    const deliveryInstructions = cleanString(body.deliveryInstructions, 180);
    const paymentMethod = body.paymentMethod as PaymentMethod;
    const upiHandle = cleanString(body.upiHandle, 80);
    const promoCode = cleanString(body.promoCode, 32);
    const scheduledSlot = cleanString(body.scheduledSlot, 40);
    const deliveryTags = Array.isArray(body.deliveryTags)
      ? [...new Set(body.deliveryTags.filter((t: unknown) => typeof t === 'string' && ALLOWED_DELIVERY_TAGS.has(t)))]
      : [];
    const tip = typeof body.tip === 'number' ? body.tip : 0;
    const goldMember = Boolean(body.goldMember);

    if (customerName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    const digitCount = customerPhone.replace(/\D/g, '').length;
    if (digitCount < 10) {
      res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
      return;
    }
    if (fulfillmentType === 'delivery' && address.length < 8) {
      res.status(400).json({ error: 'Please enter your complete delivery address.' });
      return;
    }
    if (fulfillmentType === 'dine_in' && !tableNumber) {
      res.status(400).json({ error: 'Please enter or scan a table number for dine-in ordering.' });
      return;
    }
    if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
      res.status(400).json({ error: 'Please select a valid payment method.' });
      return;
    }
    if (paymentMethod === 'upi' && upiHandle && !upiHandle.includes('@')) {
      res.status(400).json({ error: 'Please enter a valid UPI ID (example: name@upi).' });
      return;
    }

    const result = createOrder({
      customerName,
      customerPhone,
      fulfillmentType,
      tableNumber: fulfillmentType === 'dine_in' ? tableNumber : undefined,
      address,
      landmark: landmark || undefined,
      deliveryInstructions: deliveryInstructions || undefined,
      deliveryTags: deliveryTags.length > 0 ? (deliveryTags as string[]) : undefined,
      scheduledSlot: scheduledSlot && scheduledSlot !== 'ASAP' && fulfillmentType !== 'dine_in' ? scheduledSlot : undefined,
      paymentMethod,
      upiHandle: paymentMethod === 'upi' && upiHandle ? upiHandle : undefined,
      items: body.items,
      promoCode: promoCode || undefined,
      tip,
      goldMember,
    });

    if (result.error || !result.order) {
      res.status(400).json({ error: result.error || 'Could not place order.' });
      return;
    }
    res.status(201).json({ order: result.order });
  });

  app.get('/api/orders/:orderId', (req, res) => {
    const rawId = cleanString(req.params.orderId, 32).replace(/^#/, '').toUpperCase();
    const order = getStore().orders.find((o) => o.id.toUpperCase() === rawId);
    if (!order) {
      res.status(404).json({ error: `Order ${rawId} was not found.` });
      return;
    }
    res.json({ order: maskOrderForPublic(order) });
  });

  app.get('/api/orders/:orderId/stream', (req, res) => {
    const rawId = cleanString(req.params.orderId, 32).replace(/^#/, '').toUpperCase();
    const order = getStore().orders.find((o) => o.id.toUpperCase() === rawId);
    if (!order) {
      res.status(404).json({ error: `Order ${rawId} was not found.` });
      return;
    }
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(`data: ${JSON.stringify({ order: maskOrderForPublic(order) })}\n\n`);

    let set = orderStreams.get(rawId);
    if (!set) {
      set = new Set();
      orderStreams.set(rawId, set);
    }
    set.add(res);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      const current = orderStreams.get(rawId);
      if (current) {
        current.delete(res);
        if (current.size === 0) orderStreams.delete(rawId);
      }
    });
  });

  app.post('/api/dining-bills', (req, res) => {
    const tableNumber = cleanString(req.body?.tableNumber, 16);
    const guestName = cleanString(req.body?.guestName, 80);
    const guestPhone = cleanString(req.body?.guestPhone, 20).replace(/[^\d+\s-]/g, '');
    const billAmount = Math.round(Number(req.body?.billAmount));
    const paymentMethod = req.body?.paymentMethod === 'card' ? 'card' : 'upi';
    const goldApplied = Boolean(req.body?.goldMember);

    if (!tableNumber) {
      res.status(400).json({ error: 'Please enter your table number.' });
      return;
    }
    if (guestName.length < 2) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    if (guestPhone.replace(/\D/g, '').length < 10) {
      res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
      return;
    }
    if (!Number.isFinite(billAmount) || billAmount < 100 || billAmount > 50000) {
      res.status(400).json({ error: 'Bill amount must be between ₹100 and ₹50,000.' });
      return;
    }

    const instantDiscount = Math.round((billAmount * DINING_INSTANT_DISCOUNT_PERCENT) / 100);
    const goldDiscount = goldApplied
      ? Math.round((billAmount * GOLD_DISCOUNT_PERCENT) / 100)
      : 0;
    const finalAmount = Math.max(0, billAmount - instantDiscount - goldDiscount);

    const payment: BillPayment = {
      id: `BILL-${Math.floor(1000 + Math.random() * 8999)}`,
      tableNumber,
      guestName,
      guestPhone,
      billAmount,
      instantDiscount,
      goldDiscount,
      finalAmount,
      paymentMethod,
      goldApplied,
      status: 'Paid',
      createdAt: new Date().toISOString(),
    };

    updateStore((draft) => {
      draft.billPayments.unshift(payment);
    });
    res.status(201).json({ billPayment: payment });
  });

  app.get('/api/reviews', (_req, res) => {
    res.json({ reviews: getStore().reviews });
  });

  app.post('/api/reviews', (req, res) => {
    const authorName = cleanString(req.body?.authorName, 60);
    const dishOrdered = cleanString(req.body?.dishOrdered, 80);
    const comment = cleanString(req.body?.comment, 400);
    const rating = Number(req.body?.rating);

    if (authorName.length < 2) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
      return;
    }
    if (comment.length < 8) {
      res.status(400).json({ error: 'Please write a short review (at least 8 characters).' });
      return;
    }

    const review = {
      id: `rev-${Date.now()}`,
      authorName,
      rating,
      dishOrdered: dishOrdered || 'Dine-in / Delivery',
      comment,
      createdAt: new Date().toISOString(),
    };
    updateStore((draft) => {
      draft.reviews.unshift(review);
    });
    res.status(201).json({ review });
  });

  app.post('/api/reservations', (req, res) => {
    const guestName = cleanString(req.body?.guestName, 80);
    const guestPhone = cleanString(req.body?.guestPhone, 20).replace(/[^\d+\s-]/g, '');
    const partySize = Number(req.body?.partySize);
    const date = cleanString(req.body?.date, 20);
    const timeSlot = cleanString(req.body?.timeSlot, 20);
    const seatingPreference = req.body?.seatingPreference === 'Outdoor' ? 'Outdoor' : 'Indoor';
    const notes = cleanString(req.body?.notes, 180);

    if (guestName.length < 2) {
      res.status(400).json({ error: 'Please enter the guest name.' });
      return;
    }
    if (guestPhone.replace(/\D/g, '').length < 10) {
      res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
      return;
    }
    if (!Number.isInteger(partySize) || partySize < 1 || partySize > 20) {
      res.status(400).json({ error: 'Party size must be between 1 and 20 guests.' });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: 'Please select a valid date.' });
      return;
    }
    if (timeSlot.length < 4) {
      res.status(400).json({ error: 'Please choose a seating time slot.' });
      return;
    }

    const reservation = {
      id: `RES-${Math.floor(200 + Math.random() * 799)}`,
      guestName,
      guestPhone,
      partySize,
      date,
      timeSlot,
      seatingPreference: seatingPreference as 'Indoor' | 'Outdoor',
      notes: notes || undefined,
      status: 'Confirmed' as const,
      createdAt: new Date().toISOString(),
    };

    updateStore((draft) => {
      draft.reservations.unshift(reservation);
    });
    res.status(201).json({ reservation });
  });

  app.post('/api/newsletter', (req, res) => {
    const email = cleanString(req.body?.email, 120).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    let alreadySubscribed = false;
    updateStore((draft) => {
      if (draft.newsletter.some((n) => n.email === email)) {
        alreadySubscribed = true;
        return;
      }
      draft.newsletter.push({ email, subscribedAt: new Date().toISOString() });
    });
    res.status(alreadySubscribed ? 200 : 201).json({
      message: alreadySubscribed
        ? 'You are already subscribed to seasonal offers.'
        : 'Subscribed! Watch your inbox for seasonal menus & promo codes.',
    });
  });

  app.post('/api/contact', (req, res) => {
    const name = cleanString(req.body?.name, 80);
    const phone = cleanString(req.body?.phone, 20);
    const email = cleanString(req.body?.email, 120);
    const message = cleanString(req.body?.message, 600);

    if (name.length < 2 || message.length < 6) {
      res.status(400).json({ error: 'Please enter your name and message.' });
      return;
    }
    const contact = {
      id: `MSG-${Date.now()}`,
      name,
      phone,
      email: email || undefined,
      message,
      createdAt: new Date().toISOString(),
    };
    updateStore((draft) => {
      draft.contacts.unshift(contact);
    });
    res.status(201).json({
      message: 'Thank you! Our team will get back to you shortly.',
    });
  });

  // ---------- Restaurant Partner Auth & Protected Portal APIs ----------

  app.get('/api/partner/auth/status', (req, res) => {
    const { configured, envOverride } = isPartnerConfigured();
    const authenticated = isTokenValid(getAuthToken(req));
    res.json({ configured, envOverride, authenticated });
  });

  app.post('/api/partner/auth/setup', (req, res) => {
    const { configured, envOverride } = isPartnerConfigured();
    if (envOverride || configured) {
      res.status(403).json({ error: 'Partner password is already configured.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6 || password.length > 100) {
      res.status(400).json({ error: 'Password must be between 6 and 100 characters.' });
      return;
    }
    const { salt, hash } = hashPassword(password);
    updateStore((draft) => {
      draft.partnerAuth = {
        salt,
        hash,
        claimedAt: new Date().toISOString(),
      };
    });
    const token = crypto.randomBytes(32).toString('hex');
    partnerSessions.set(token, Date.now() + SESSION_TTL_MS);
    res.status(201).json({ token });
  });

  app.post('/api/partner/auth/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Please enter the partner password.' });
      return;
    }
    const envPasscode = (process.env.PARTNER_PASSCODE || '').trim();
    let ok = false;
    if (envPasscode.length > 0) {
      ok = timingSafeStringEqual(password, envPasscode);
    } else {
      const saved = getStore().partnerAuth;
      if (!saved) {
        res.status(400).json({ error: 'No partner password set up yet. Please create one first.' });
        return;
      }
      ok = verifyPasswordHash(password, saved.salt, saved.hash);
    }
    if (!ok) {
      res.status(401).json({ error: 'Incorrect password. Please try again.' });
      return;
    }
    const token = crypto.randomBytes(32).toString('hex');
    partnerSessions.set(token, Date.now() + SESSION_TTL_MS);
    res.json({ token });
  });

  app.post('/api/partner/auth/logout', (req, res) => {
    const token = getAuthToken(req);
    if (token) partnerSessions.delete(token);
    res.json({ ok: true });
  });

  app.get('/api/partner/orders', requirePartnerAuth, (_req, res) => {
    res.json({ orders: getStore().orders });
  });

  app.get('/api/partner/orders/export.csv', requirePartnerAuth, (_req, res) => {
    const headers = [
      'Order ID',
      'Date',
      'Customer Name',
      'Phone',
      'Fulfillment',
      'Status',
      'Payment',
      'Promo Code',
      'Gold Applied',
      'Subtotal (INR)',
      'Discounts (INR)',
      'GST (INR)',
      'Total (INR)',
      'Items',
    ];
    const rows = getStore().orders.map((o) => [
      o.id,
      o.createdAt,
      o.customerName,
      o.customerPhone,
      o.fulfillmentType,
      o.status,
      o.paymentMethod,
      o.appliedPromoCode || '',
      o.goldApplied ? 'Yes' : 'No',
      o.subtotal,
      o.discount + o.goldDiscount,
      o.tax,
      o.total,
      o.items.map((i) => `${i.quantity}x ${i.name}`).join('; '),
    ]);
    const csv = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="restaurant-orders.csv"');
    res.send(csv);
  });

  app.patch('/api/partner/orders/:orderId/status', requirePartnerAuth, (req, res) => {
    const orderId = cleanString(req.params.orderId, 32);
    const status = req.body?.status as OrderStatus;
    const rejectionReason = cleanString(req.body?.rejectionReason, 160);
    if (!VALID_ORDER_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const result = updateOrderStatus(orderId, status, rejectionReason || undefined);
    if (result.error || !result.order) {
      res.status(404).json({ error: result.error || 'Order not found.' });
      return;
    }
    broadcastOrderUpdate(result.order);
    res.json({ order: result.order });
  });

  app.patch('/api/partner/orders/:orderId/prep-time', requirePartnerAuth, (req, res) => {
    const orderId = cleanString(req.params.orderId, 32);
    const mins = Math.round(Number(req.body?.estimatedPrepMins));
    if (!Number.isFinite(mins) || mins < 5 || mins > 120) {
      res.status(400).json({ error: 'Prep time must be between 5 and 120 minutes.' });
      return;
    }
    let updated: Order | null = null;
    updateStore((draft) => {
      const target = draft.orders.find((o) => o.id.toUpperCase() === orderId.toUpperCase());
      if (target) {
        target.estimatedPrepMins = mins;
        target.updatedAt = new Date().toISOString();
        target.timeline.push({
          status: target.status,
          timestamp: target.updatedAt,
          note: `Estimated time updated to ${mins} mins by kitchen.`,
        });
        updated = { ...target };
      }
    });
    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    broadcastOrderUpdate(updated);
    res.json({ order: updated });
  });

  // Partner Asset Library & Safe Local Image Upload
  app.get('/api/partner/assets', requirePartnerAuth, (_req, res) => {
    try {
      const files = fs
        .readdirSync(FOOD_IMAGES_DIR)
        .filter((f) => /\.(jpe?g|png|webp)$/i.test(f) && !f.startsWith('hero_'))
        .sort();
      const assets = files.map((filename) => ({
        url: `/src/assets/images/${filename}`,
        label: filename
          .replace(/^(cat_|dish_)/, '')
          .replace(/_\d+\.(jpe?g|png|webp)$/i, '')
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (m) => m.toUpperCase()),
      }));
      // Also include any uploaded custom images
      if (fs.existsSync(UPLOADS_DIR)) {
        const uploaded = fs
          .readdirSync(UPLOADS_DIR)
          .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
          .sort()
          .reverse()
          .map((filename) => ({
            url: `/uploads/${filename}`,
            label: `Uploaded ${filename.slice(0, 8)}`,
          }));
        res.json({ assets: [...uploaded, ...assets] });
        return;
      }
      res.json({ assets });
    } catch {
      res.json({ assets: [] });
    }
  });

  app.post(
    '/api/partner/upload-image',
    express.json({ limit: '4mb' }),
    requirePartnerAuth,
    (req, res) => {
      const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl.trim() : '';
      const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        res.status(400).json({ error: 'Upload a valid PNG, JPG, or WEBP image.' });
        return;
      }
      const rawExt = match[1].toLowerCase();
      const ext: 'png' | 'jpg' | 'webp' = rawExt === 'jpeg' ? 'jpg' : (rawExt as 'png' | 'jpg' | 'webp');
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length < 32 || buffer.length > 2.5 * 1024 * 1024) {
        res.status(400).json({ error: 'Image must be smaller than 2.5 MB.' });
        return;
      }
      if (!verifyImageMagicBytes(buffer, ext)) {
        res.status(400).json({ error: 'Uploaded file content does not match the image format.' });
        return;
      }
      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }
      const filename = `img-${crypto.randomBytes(8).toString('hex')}.${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }
      fs.writeFileSync(targetPath, buffer);
      res.status(201).json({ url: `/uploads/${filename}` });
    }
  );

  // Full Menu Item CRUD (Dynamic Categories + Picture + Tags + Recipe)
  app.post('/api/partner/menu', requirePartnerAuth, (req, res) => {
    const body = req.body || {};
    const name = cleanString(body.name, 80);
    const category = cleanString(body.category, 60);
    const description = cleanString(body.description, 320);
    const diet = body.diet as DietaryType;
    const price = Math.round(Number(body.price));
    const prepTimeMins = Math.round(Number(body.prepTimeMins) || 20);
    const isPopular = Boolean(body.isPopular);
    const available = typeof body.available === 'boolean' ? body.available : true;
    const customImage = cleanString(body.image, 400);
    const specialTags = sanitizeTags(body.specialTags);
    const recipe = sanitizeRecipe(body.recipe);
    const ratingInput = Number(body.rating);
    const rating =
      Number.isFinite(ratingInput) && ratingInput >= 1 && ratingInput <= 5
        ? Number(ratingInput.toFixed(1))
        : 4.5;

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter a valid dish name.' });
      return;
    }
    const categoryExists = getStore().categories.some((c) => c.id === category || c.name === category);
    if (!categoryExists) {
      res.status(400).json({ error: 'Please select a valid menu category.' });
      return;
    }
    const canonicalCat =
      getStore().categories.find((c) => c.id === category || c.name === category)?.id || category;
    if (!VALID_DIETS.includes(diet)) {
      res.status(400).json({ error: 'Please choose Veg, Non-Veg, or Egg.' });
      return;
    }
    if (!Number.isFinite(price) || price < 15 || price > 15000) {
      res.status(400).json({ error: 'Price must be between ₹15 and ₹15,000.' });
      return;
    }
    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    const slugBase = baseSlug || `dish-${Date.now()}`;
    const safeImage = isSafeImageUrl(customImage)
      ? customImage
      : getDefaultCategoryImage(canonicalCat);

    let created: MenuItem | null = null;
    updateStore((draft) => {
      let id = slugBase;
      let suffix = 2;
      while (draft.menu.some((m) => m.id === id)) {
        id = `${slugBase}-${suffix}`;
        suffix += 1;
      }
      const newItem: MenuItem = {
        id,
        name,
        category: canonicalCat,
        diet,
        price,
        description: description || `${name} freshly prepared to order.`,
        image: safeImage,
        rating,
        reviewsCount: 1,
        isPopular,
        available,
        prepTimeMins: Math.max(5, Math.min(120, prepTimeMins)),
        specialTags: specialTags.length > 0 ? specialTags : undefined,
        recipe,
      };
      draft.menu.unshift(newItem);
      draft.deletedSeedIds = draft.deletedSeedIds.filter((x) => x !== id);
      created = newItem;
    });
    res.status(201).json({ item: created });
  });

  app.post('/api/partner/menu/bulk', requirePartnerAuth, (req, res) => {
    const itemIds = Array.isArray(req.body?.itemIds)
      ? req.body.itemIds.map((id: unknown) => cleanString(id, 80)).filter(Boolean)
      : [];
    const action = cleanString(req.body?.action, 40);
    const value = req.body?.value;

    if (itemIds.length === 0) {
      res.status(400).json({ error: 'Select at least one dish first.' });
      return;
    }
    const idSet = new Set(itemIds);
    let affected = 0;

    updateStore((draft) => {
      if (action === 'move_category') {
        const targetCat = cleanString(value, 60);
        if (!draft.categories.some((c) => c.id === targetCat)) return;
        for (const m of draft.menu) {
          if (idSet.has(m.id)) {
            m.category = targetCat;
            affected += 1;
          }
        }
      } else if (action === 'set_available' && typeof value === 'boolean') {
        for (const m of draft.menu) {
          if (idSet.has(m.id)) {
            m.available = value;
            affected += 1;
          }
        }
      } else if (action === 'set_popular' && typeof value === 'boolean') {
        for (const m of draft.menu) {
          if (idSet.has(m.id)) {
            m.isPopular = value;
            affected += 1;
          }
        }
      } else if (action === 'add_tag') {
        const tag = cleanString(value, 24);
        if (!tag) return;
        for (const m of draft.menu) {
          if (idSet.has(m.id)) {
            const current = Array.isArray(m.specialTags) ? [...m.specialTags] : [];
            if (!current.some((t) => t.toLowerCase() === tag.toLowerCase()) && current.length < 6) {
              current.push(tag);
              m.specialTags = current;
            }
            affected += 1;
          }
        }
      } else if (action === 'remove_tag') {
        const tag = cleanString(value, 24).toLowerCase();
        if (!tag) return;
        for (const m of draft.menu) {
          if (idSet.has(m.id) && Array.isArray(m.specialTags)) {
            m.specialTags = m.specialTags.filter((t) => t.toLowerCase() !== tag);
            if (m.specialTags.length === 0) m.specialTags = undefined;
            affected += 1;
          }
        }
      } else if (action === 'adjust_price_percent') {
        const pct = Number(value);
        if (!Number.isFinite(pct) || pct < -80 || pct > 200) return;
        for (const m of draft.menu) {
          if (idSet.has(m.id)) {
            m.price = Math.max(15, Math.min(15000, Math.round(m.price * (1 + pct / 100))));
            affected += 1;
          }
        }
      }
    });

    res.json({ ok: true, affected });
  });

  app.patch('/api/partner/menu/:itemId', requirePartnerAuth, (req, res) => {
    const itemId = cleanString(req.params.itemId, 80);
    const {
      available,
      price,
      name,
      category,
      diet,
      description,
      isPopular,
      prepTimeMins,
      image,
      specialTags,
      recipe,
      rating,
      reviewsCount,
    } = req.body || {};
    let updatedItem: MenuItem | null = null;
    let error = '';

    updateStore((draft) => {
      const target = draft.menu.find((m) => m.id === itemId);
      if (!target) {
        error = 'Menu item not found.';
        return;
      }
      if (typeof available === 'boolean') target.available = available;
      if (typeof isPopular === 'boolean') target.isPopular = isPopular;
      if (typeof price === 'number' && Number.isFinite(price) && price >= 15 && price <= 15000) {
        target.price = Math.round(price);
      }
      if (typeof name === 'string' && name.trim().length >= 2) {
        target.name = name.trim().slice(0, 80);
      }
      if (typeof category === 'string') {
        const matchCat = draft.categories.find((c) => c.id === category || c.name === category);
        if (matchCat) {
          target.category = matchCat.id;
        }
      }
      if (typeof diet === 'string' && VALID_DIETS.includes(diet as DietaryType)) {
        target.diet = diet as DietaryType;
      }
      if (typeof description === 'string') {
        target.description = description.trim().slice(0, 320);
      }
      if (typeof prepTimeMins === 'number' && Number.isFinite(prepTimeMins)) {
        target.prepTimeMins = Math.max(5, Math.min(120, Math.round(prepTimeMins)));
      }
      if (typeof image === 'string') {
        const trimmedImg = image.trim();
        if (isSafeImageUrl(trimmedImg)) {
          target.image = trimmedImg;
        }
      }
      if (Array.isArray(specialTags)) {
        const cleaned = sanitizeTags(specialTags);
        target.specialTags = cleaned.length > 0 ? cleaned : undefined;
      }
      if (typeof rating === 'number' && Number.isFinite(rating) && rating >= 1 && rating <= 5) {
        target.rating = Number(rating.toFixed(1));
      }
      if (typeof reviewsCount === 'number' && Number.isFinite(reviewsCount) && reviewsCount >= 0) {
        target.reviewsCount = Math.round(reviewsCount);
      }
      if (recipe === null) {
        target.recipe = undefined;
      } else if (recipe !== undefined) {
        const parsed = sanitizeRecipe(recipe);
        if (parsed) target.recipe = parsed;
      }
      updatedItem = { ...target };
    });

    if (error || !updatedItem) {
      res.status(404).json({ error: error || 'Menu item not found.' });
      return;
    }
    res.json({ item: updatedItem });
  });

  app.delete('/api/partner/menu/:itemId', requirePartnerAuth, (req, res) => {
    const itemId = cleanString(req.params.itemId, 80);
    let deleted = false;
    updateStore((draft) => {
      const before = draft.menu.length;
      draft.menu = draft.menu.filter((m) => m.id !== itemId);
      deleted = draft.menu.length < before;
      if (deleted && isSeedMenuItemId(itemId) && !draft.deletedSeedIds.includes(itemId)) {
        draft.deletedSeedIds.push(itemId);
      }
    });
    if (!deleted) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Partner Category Management (Create, Rename with Cascade, Image, Reorder, Delete)
  app.get('/api/partner/categories', requirePartnerAuth, (_req, res) => {
    res.json({ categories: getCategories() });
  });

  app.post('/api/partner/categories', requirePartnerAuth, (req, res) => {
    const name = cleanString(req.body?.name, 50);
    const description = cleanString(req.body?.description, 160);
    const image = cleanString(req.body?.image, 400);
    if (name.length < 2) {
      res.status(400).json({ error: 'Category name must be at least 2 characters.' });
      return;
    }
    if (getStore().categories.some((c) => c.id.toLowerCase() === name.toLowerCase() || c.name.toLowerCase() === name.toLowerCase())) {
      res.status(409).json({ error: `Category "${name}" already exists.` });
      return;
    }
    const safeImage = isSafeImageUrl(image)
      ? image
      : '/src/assets/images/dish_dal_makhani_1798561610121.jpg';

    let created: CategoryRecord | null = null;
    updateStore((draft) => {
      const maxOrder = draft.categories.reduce((m, c) => Math.max(m, c.order ?? 0), -1);
      const record: CategoryRecord = {
        id: name,
        name,
        description: description || `Curated ${name.toLowerCase()} selections`,
        image: safeImage,
        order: maxOrder + 1,
      };
      draft.categories.push(record);
      created = record;
    });
    res.status(201).json({ category: created, categories: getCategories() });
  });

  app.patch('/api/partner/categories/:categoryId', requirePartnerAuth, (req, res) => {
    const categoryId = cleanString(req.params.categoryId, 60);
    const nextName = typeof req.body?.name === 'string' ? cleanString(req.body.name, 50) : undefined;
    const nextDescription =
      typeof req.body?.description === 'string' ? cleanString(req.body.description, 160) : undefined;
    const nextImage = typeof req.body?.image === 'string' ? cleanString(req.body.image, 400) : undefined;
    const moveDirection = req.body?.moveDirection as 'up' | 'down' | undefined;

    let status = 200;
    let error = '';
    let updated: CategoryRecord | null = null;

    updateStore((draft) => {
      const sorted = [...draft.categories].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      const idx = sorted.findIndex((c) => c.id === categoryId || c.name === categoryId);
      if (idx === -1) {
        status = 404;
        error = 'Category not found.';
        return;
      }
      const target = sorted[idx];
      const oldId = target.id;

      if (nextName !== undefined) {
        if (nextName.length < 2) {
          status = 400;
          error = 'Category name must be at least 2 characters.';
          return;
        }
        const duplicate = sorted.some(
          (c, i) => i !== idx && (c.id.toLowerCase() === nextName.toLowerCase() || c.name.toLowerCase() === nextName.toLowerCase())
        );
        if (duplicate) {
          status = 409;
          error = `Another category named "${nextName}" already exists.`;
          return;
        }
        target.name = nextName;
        target.id = nextName;
        // Cascade rename to every menu item inside this category
        if (oldId !== nextName) {
          for (const item of draft.menu) {
            if (item.category === oldId) {
              item.category = nextName;
            }
          }
        }
      }
      if (nextDescription !== undefined) {
        target.description = nextDescription;
      }
      if (nextImage !== undefined && isSafeImageUrl(nextImage)) {
        target.image = nextImage;
      }
      if (moveDirection === 'up' && idx > 0) {
        const tmp = sorted[idx - 1];
        sorted[idx - 1] = sorted[idx];
        sorted[idx] = tmp;
      } else if (moveDirection === 'down' && idx < sorted.length - 1) {
        const tmp = sorted[idx + 1];
        sorted[idx + 1] = sorted[idx];
        sorted[idx] = tmp;
      }
      sorted.forEach((c, i) => {
        c.order = i;
      });
      draft.categories = sorted;
      updated = { ...target };
    });

    if (error || !updated) {
      res.status(status).json({ error: error || 'Could not update category.' });
      return;
    }
    res.json({ category: updated, categories: getCategories() });
  });

  app.delete('/api/partner/categories/:categoryId', requirePartnerAuth, (req, res) => {
    const categoryId = cleanString(req.params.categoryId, 60);
    const moveTo = cleanString(req.query.moveTo, 60);
    let status = 200;
    let error = '';

    updateStore((draft) => {
      if (draft.categories.length <= 1) {
        status = 400;
        error = 'At least one category must remain.';
        return;
      }
      const target = draft.categories.find((c) => c.id === categoryId || c.name === categoryId);
      if (!target) {
        status = 404;
        error = 'Category not found.';
        return;
      }
      const dishesInCat = draft.menu.filter((m) => m.category === target.id);
      if (dishesInCat.length > 0) {
        const fallback = draft.categories.find((c) => c.id !== target.id && (c.id === moveTo || c.name === moveTo));
        if (!fallback) {
          status = 400;
          error = `Reassign all ${dishesInCat.length} dishes in "${target.name}" to another category first.`;
          return;
        }
        for (const item of dishesInCat) {
          item.category = fallback.id;
        }
      }
      draft.categories = draft.categories
        .filter((c) => c.id !== target.id)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((c, i) => ({ ...c, order: i }));
    });

    if (error) {
      res.status(status).json({ error });
      return;
    }
    res.json({ ok: true, categories: getCategories() });
  });

  // Partner CRM (Unified Customer Directory, Tags, Notes, Follow-ups, Inquiries, Newsletter)
  app.get('/api/partner/crm', requirePartnerAuth, (_req, res) => {
    res.json(getCrmOverview());
  });

  app.post('/api/partner/crm/customers', requirePartnerAuth, (req, res) => {
    const body = req.body || {};
    const name = cleanString(body.name, 80);
    const phone = cleanString(body.phone, 24);
    const email = cleanString(body.email, 120);
    const notes = cleanString(body.notes, 600);
    const birthday = cleanString(body.birthday, 20) || undefined;
    const anniversary = cleanString(body.anniversary, 20) || undefined;
    const tags = sanitizeTags(body.tags);
    const followUpStatus: CrmFollowUpStatus = VALID_FOLLOW_UP_STATUSES.includes(body.followUpStatus)
      ? body.followUpStatus
      : 'none';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter a customer name.' });
      return;
    }
    if (!phone && !email) {
      res.status(400).json({ error: 'Provide at least a phone number or email.' });
      return;
    }
    const key = normalizeCustomerKey({ phone, email, name });
    const now = new Date().toISOString();
    let profile: CrmCustomerProfile | null = null;
    updateStore((draft) => {
      if (!Array.isArray(draft.crmProfiles)) draft.crmProfiles = [];
      const existing = draft.crmProfiles.find((p) => p.key === key);
      if (existing) {
        existing.name = name;
        existing.phone = phone || existing.phone;
        existing.email = email || existing.email;
        existing.notes = notes;
        existing.birthday = birthday;
        existing.anniversary = anniversary;
        existing.tags = tags;
        existing.followUpStatus = followUpStatus;
        existing.updatedAt = now;
        profile = { ...existing };
      } else {
        const created: CrmCustomerProfile = {
          key,
          name,
          phone,
          email,
          tags,
          notes,
          birthday,
          anniversary,
          followUpStatus,
          createdAt: now,
          updatedAt: now,
        };
        draft.crmProfiles.push(created);
        profile = created;
      }
    });
    res.status(201).json({ profile, crm: getCrmOverview() });
  });

  app.patch('/api/partner/crm/customers/:customerKey', requirePartnerAuth, (req, res) => {
    const key = decodeURIComponent(cleanString(req.params.customerKey, 120));
    const body = req.body || {};
    const now = new Date().toISOString();

    let updated: CrmCustomerProfile | null = null;
    updateStore((draft) => {
      if (!Array.isArray(draft.crmProfiles)) draft.crmProfiles = [];
      let profile = draft.crmProfiles.find((p) => p.key === key);
      if (!profile) {
        profile = {
          key,
          name: cleanString(body.name, 80) || 'Guest Customer',
          phone: cleanString(body.phone, 24),
          email: cleanString(body.email, 120),
          tags: [],
          notes: '',
          followUpStatus: 'none',
          createdAt: now,
          updatedAt: now,
        };
        draft.crmProfiles.push(profile);
      }
      if (typeof body.name === 'string' && body.name.trim().length >= 2) {
        profile.name = cleanString(body.name, 80);
      }
      if (typeof body.phone === 'string') profile.phone = cleanString(body.phone, 24);
      if (typeof body.email === 'string') profile.email = cleanString(body.email, 120);
      if (typeof body.notes === 'string') profile.notes = cleanString(body.notes, 600);
      if (typeof body.birthday === 'string') profile.birthday = cleanString(body.birthday, 20) || undefined;
      if (typeof body.anniversary === 'string') profile.anniversary = cleanString(body.anniversary, 20) || undefined;
      if (Array.isArray(body.tags)) profile.tags = sanitizeTags(body.tags);
      if (VALID_FOLLOW_UP_STATUSES.includes(body.followUpStatus)) {
        profile.followUpStatus = body.followUpStatus;
      }
      profile.updatedAt = now;
      updated = { ...profile };
    });
    res.json({ profile: updated, crm: getCrmOverview() });
  });

  app.delete('/api/partner/crm/customers/:customerKey', requirePartnerAuth, (req, res) => {
    const key = decodeURIComponent(cleanString(req.params.customerKey, 120));
    updateStore((draft) => {
      draft.crmProfiles = (draft.crmProfiles || []).filter((p) => p.key !== key);
    });
    res.json({ ok: true, crm: getCrmOverview() });
  });

  app.delete('/api/partner/crm/contacts/:contactId', requirePartnerAuth, (req, res) => {
    const contactId = cleanString(req.params.contactId, 60);
    let removed = false;
    updateStore((draft) => {
      const before = draft.contacts.length;
      draft.contacts = draft.contacts.filter((c) => c.id !== contactId);
      removed = draft.contacts.length < before;
    });
    if (!removed) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    res.json({ ok: true, crm: getCrmOverview() });
  });

  app.get('/api/partner/crm/export.csv', requirePartnerAuth, (_req, res) => {
    const overview = getCrmOverview();
    const headers = [
      'Name',
      'Phone',
      'Email',
      'Segment',
      'Tags',
      'Follow-Up Status',
      'Orders',
      'Reservations',
      'Dining Bills',
      'Reviews',
      'Lifetime Value (INR)',
      'Avg Order Value (INR)',
      'Favorite Dishes',
      'Birthday',
      'Anniversary',
      'Newsletter',
      'Notes',
      'Last Activity',
    ];
    const rows = overview.customers.map((c) => [
      c.name,
      c.phone,
      c.email,
      c.segment,
      c.tags.join('; '),
      c.followUpStatus,
      c.totalOrders,
      c.reservationsCount,
      c.billPaymentsCount,
      c.reviewsCount,
      c.lifetimeValue,
      c.avgOrderValue,
      c.favoriteDishes.map((d) => `${d.name} (${d.count})`).join('; '),
      c.birthday || '',
      c.anniversary || '',
      c.newsletterSubscribed ? 'Yes' : 'No',
      c.notes,
      c.lastActivityAt,
    ]);
    const csv = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="restaurant-crm-customers.csv"');
    res.send(csv);
  });

  // Partner Promo Management
  app.get('/api/partner/promos', requirePartnerAuth, (_req, res) => {
    res.json({ promos: getStore().promos });
  });

  app.post('/api/partner/promos', requirePartnerAuth, (req, res) => {
    const code = cleanString(req.body?.code, 20).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const title = cleanString(req.body?.title, 60);
    const description = cleanString(req.body?.description, 120);
    const type = req.body?.type === 'percent' ? 'percent' : 'flat';
    const value = Math.round(Number(req.body?.value));
    const maxDiscount = Math.round(Number(req.body?.maxDiscount));
    const minOrder = Math.round(Number(req.body?.minOrder));

    if (code.length < 3) {
      res.status(400).json({ error: 'Promo code must be 3–20 letters/numbers.' });
      return;
    }
    if (!title) {
      res.status(400).json({ error: 'Please enter a short offer title.' });
      return;
    }
    if (!Number.isFinite(value) || value < 1 || (type === 'percent' && value > 70)) {
      res.status(400).json({ error: 'Enter a valid discount value (1–70% or flat amount).' });
      return;
    }
    if (!Number.isFinite(minOrder) || minOrder < 0) {
      res.status(400).json({ error: 'Minimum order amount must be 0 or higher.' });
      return;
    }
    const exists = getStore().promos.some((p) => p.code === code);
    if (exists) {
      res.status(409).json({ error: `Promo code ${code} already exists.` });
      return;
    }

    const promo: PromoRecord = {
      code,
      title,
      description:
        description ||
        (type === 'percent'
          ? `${value}% off above ₹${minOrder}`
          : `Flat ₹${value} off above ₹${minOrder}`),
      type,
      value,
      maxDiscount:
        Number.isFinite(maxDiscount) && maxDiscount > 0
          ? maxDiscount
          : type === 'flat'
          ? value
          : 150,
      minOrder,
      active: true,
    };

    updateStore((draft) => {
      draft.promos.unshift(promo);
    });
    res.status(201).json({ promo });
  });

  app.patch('/api/partner/promos/:code', requirePartnerAuth, (req, res) => {
    const code = cleanString(req.params.code, 20).toUpperCase();
    const active = req.body?.active;
    if (typeof active !== 'boolean') {
      res.status(400).json({ error: 'Active boolean required.' });
      return;
    }
    let updated = null;
    updateStore((draft) => {
      const target = draft.promos.find((p) => p.code === code);
      if (target) {
        target.active = active;
        updated = { ...target };
      }
    });
    if (!updated) {
      res.status(404).json({ error: 'Promo not found.' });
      return;
    }
    res.json({ promo: updated });
  });

  app.delete('/api/partner/promos/:code', requirePartnerAuth, (req, res) => {
    const code = cleanString(req.params.code, 20).toUpperCase();
    let deleted = false;
    updateStore((draft) => {
      const before = draft.promos.length;
      draft.promos = draft.promos.filter((p) => p.code !== code);
      deleted = draft.promos.length < before;
    });
    if (!deleted) {
      res.status(404).json({ error: 'Promo not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/partner/analytics', requirePartnerAuth, (_req, res) => {
    res.json(getPartnerAnalytics());
  });

  app.get('/api/partner/reservations', requirePartnerAuth, (_req, res) => {
    res.json({ reservations: getStore().reservations });
  });

  app.get('/api/partner/dining-bills', requirePartnerAuth, (_req, res) => {
    res.json({ billPayments: getStore().billPayments });
  });

  app.patch('/api/partner/reservations/:reservationId', requirePartnerAuth, (req, res) => {
    const reservationId = cleanString(req.params.reservationId, 32);
    const status = req.body?.status;
    const assignedTable = typeof req.body?.assignedTable === 'string'
      ? cleanString(req.body.assignedTable, 24)
      : undefined;
    if (status !== undefined && !VALID_RESERVATION_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid reservation status.' });
      return;
    }
    let updated = null;
    updateStore((draft) => {
      const target = draft.reservations.find((r) => r.id === reservationId);
      if (target) {
        if (status !== undefined) target.status = status;
        if (assignedTable !== undefined) {
          target.assignedTable = assignedTable || undefined;
        }
        updated = { ...target };
      }
    });
    if (!updated) {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }
    res.json({ reservation: updated });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // ---------- Frontend Hosting (Vite Dev Middleware or Production Dist) ----------
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (indexFile.startsWith(distDir + path.sep) && fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Restaurant showcase server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
