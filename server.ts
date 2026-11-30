import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { escapeHtml, insertRow, jsonError, sendTransactionalEmail, validEmail } from './server/services.ts';

const PORT = Number(process.env.PORT) || 3000;

function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    return null;
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

function getBearerToken(req: Request): string | null {
  const value = req.headers.authorization;
  const match = typeof value === 'string' ? value.match(/^Bearer\s+(.+)$/i) : null;
  return match?.[1]?.trim() || null;
}

function toPublicUser(user: {
  id: string;
  email?: string;
  created_at?: string;
  user_metadata?: Record<string, unknown>;
}) {
  return {
    id: user.id,
    name: String(user.user_metadata?.full_name || ''),
    email: user.email || '',
    businessName: String(user.user_metadata?.business_name || ''),
    createdAt: user.created_at || new Date().toISOString(),
  };
}

const VENDOR_PILLARS = ['marketplace', 'food', 'exhibitor', 'activation', 'sponsorship'];

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  if (!getSupabaseClient()) {
    console.warn('Supabase env vars (SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY) are not set. Auth and DB API endpoints will return 503 until configured.');
  }

  app.post('/api/auth/signup', async (req: Request, res: Response) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return jsonError(res, 503, 'Authentication service is not configured. Please set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.');
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const businessName = typeof req.body?.businessName === 'string' ? req.body.businessName.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2 || name.length > 80) return res.status(400).json({ error: 'Full name must be between 2 and 80 characters.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return res.status(400).json({ error: 'Please enter a valid email address.' });
    if (businessName.length > 120) return res.status(400).json({ error: 'Business name must be 120 characters or fewer.' });
    if (password.length < 8 || password.length > 128) return res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name, business_name: businessName || null } },
      });
      if (error) return res.status(400).json({ error: error.message });
      if (!data.session || !data.user) {
        return res.status(200).json({
          requiresEmailConfirmation: true,
          error: 'Your account has been created. Check your email for the confirmation link, then sign in.',
        });
      }
      return res.status(201).json({ token: data.session.access_token, user: toPublicUser(data.user) });
    } catch (error) {
      console.error('Signup error:', error);
      return jsonError(res, 500, 'Unable to complete sign up right now.');
    }
  });

  app.post('/api/auth/signin', async (req: Request, res: Response) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return jsonError(res, 503, 'Authentication service is not configured. Please set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.');
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length > 128) {
      return res.status(400).json({ error: 'Please provide a valid email and password.' });
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.session || !data.user) return res.status(401).json({ error: error?.message || 'Unable to sign in.' });
      return res.json({ token: data.session.access_token, user: toPublicUser(data.user) });
    } catch (error) {
      console.error('Signin error:', error);
      return jsonError(res, 500, 'Unable to sign in right now.');
    }
  });

  app.get('/api/auth/me', async (req: Request, res: Response) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return jsonError(res, 503, 'Authentication service is not configured. Please set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.');
    }

    const token = getBearerToken(req);
    if (!token) return res.status(401).json({ error: 'Authentication required.' });

    try {
      const { data, error } = await supabase.auth.getUser(token);
      if (error || !data.user) return res.status(401).json({ error: 'Invalid or expired session.' });
      return res.json({ user: toPublicUser(data.user) });
    } catch (error) {
      console.error('Session verification error:', error);
      return jsonError(res, 500, 'Unable to verify session right now.');
    }
  });

  // Supabase access tokens expire server-side; the client clears its in-memory copy on logout.
  app.post('/api/auth/logout', (_req: Request, res: Response) => res.json({ ok: true }));

  app.post('/api/contact', async (req: Request, res: Response) => {
    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const business = typeof body.businessName === 'string' ? body.businessName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const event = typeof body.eventInterest === 'string' ? body.eventInterest.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (name.length < 2 || name.length > 100 || !validEmail(email) || message.length < 5 || message.length > 5000) {
      return jsonError(res, 400, 'Please provide a valid name, email address, and message.');
    }
    if (business.length > 150 || phone.length > 50 || event.length > 250) {
      return jsonError(res, 400, 'One or more fields are too long.');
    }

    try {
      await insertRow('contact_messages', {
        name,
        business_name: business || null,
        email,
        phone: phone || null,
        event_interest: event || null,
        message,
        status: 'new',
      });
      const details = `<p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Business:</strong> ${escapeHtml(business || 'Not provided')}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p><strong>Phone:</strong> ${escapeHtml(phone || 'Not provided')}</p><p><strong>Event:</strong> ${escapeHtml(event || 'General inquiry')}</p><p><strong>Message:</strong><br>${escapeHtml(message).replace(/\n/g, '<br>')}</p>`;
      await sendTransactionalEmail('info@valerianevents.com', 'New website contact inquiry', details, email);
      await sendTransactionalEmail(email, 'We received your message | Valerian Events', `<p>Hello ${escapeHtml(name)},</p><p>Thank you for contacting Valerian Events. Your message has been received and our team will review it and respond as soon as possible.</p><p>Regards,<br>Valerian Events Team</p>`);
      return res.status(200).json({ ok: true });
    } catch (error) {
      console.error('Contact submission failed:', error);
      return jsonError(res, 500, 'We could not submit your message right now. Please try again or email info@valerianevents.com.');
    }
  });

  app.post('/api/vendor-application', async (req: Request, res: Response) => {
    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const business = typeof body.businessName === 'string' ? body.businessName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const pillar = VENDOR_PILLARS.includes(body.pillar) ? body.pillar : 'marketplace';
    const tierId = typeof body.tierId === 'string' ? body.tierId.trim() : '';
    const tierName = typeof body.tierName === 'string' ? body.tierName.trim() : '';
    const paymentPlan = typeof body.paymentPlan === 'string' ? body.paymentPlan.trim() : '';
    const eventId = typeof body.eventId === 'string' ? body.eventId.trim() : '';
    const eventName = typeof body.eventName === 'string' ? body.eventName.trim() : 'General Exhibitor Inquiry';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (name.length < 2 || name.length > 100 || business.length < 2 || business.length > 150 || !validEmail(email) || !tierId || tierId.length > 100 || !tierName || tierName.length > 180 || message.length > 5000) {
      return jsonError(res, 400, 'Please complete the required application fields with valid information.');
    }
    if (phone.length > 50 || category.length > 120 || eventName.length > 200 || paymentPlan.length > 100) {
      return jsonError(res, 400, 'One or more fields are too long.');
    }

    try {
      let application;
      if (pillar === 'sponsorship') {
        application = await insertRow('sponsorship_inquiries', {
          contact_name: name,
          organization_name: business,
          email,
          phone: phone || null,
          package_name: tierName,
          event_name: eventName,
          message: message || null,
          status: 'new',
        });
      } else {
        application = await insertRow('vendor_applications', {
          contact_name: name,
          business_name: business,
          email,
          phone: phone || null,
          category: category || null,
          pillar,
          tier_id: tierId,
          tier_name: tierName,
          payment_plan: paymentPlan || null,
          event_id: eventId || null,
          event_name: eventName,
          message: message || null,
          status: 'pending',
        });
      }
      const ref = application?.id || 'received';
      const summary = `<p><strong>Application reference:</strong> ${escapeHtml(ref)}</p><p><strong>Contact:</strong> ${escapeHtml(name)}</p><p><strong>Business:</strong> ${escapeHtml(business)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p><strong>Phone:</strong> ${escapeHtml(phone || 'Not provided')}</p><p><strong>Category:</strong> ${escapeHtml(category || pillar)}</p><p><strong>Opportunity:</strong> ${escapeHtml(tierName)}</p><p><strong>Event:</strong> ${escapeHtml(eventName)}</p><p><strong>Payment plan:</strong> ${escapeHtml(paymentPlan || 'To be discussed')}</p><p><strong>Message:</strong><br>${escapeHtml(message || 'No additional message')}</p>`;
      await sendTransactionalEmail('info@valerianevents.com', `New ${pillar} application — ${business}`, summary, email);
      await sendTransactionalEmail(email, 'Application received | Valerian Events', `<p>Hello ${escapeHtml(name)},</p><p>Thank you for applying to participate with Valerian Events. We have received your application for <strong>${escapeHtml(eventName)}</strong>.</p><p><strong>Application reference:</strong> ${escapeHtml(ref)}</p><p>Your application is pending review. Our team will contact you with next steps, including an invoice and secure payment instructions if approved. No payment has been taken.</p><p>Regards,<br>Valerian Events Team</p>`);
      return res.status(201).json({ ok: true, reference: ref });
    } catch (error) {
      console.error('Vendor application failed:', error);
      return jsonError(res, 500, 'We could not submit your application right now. Please try again or contact info@valerianevents.com.');
    }
  });

  app.use('/api', (_req: Request, res: Response) => res.status(404).json({ error: 'API endpoint not found.' }));

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const path = await import('node:path');
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => res.sendFile(path.resolve(distDir, 'index.html')));
  }

  app.listen(PORT, '0.0.0.0', () => console.log(`Valerian Events server listening on port ${PORT}`));
}

startServer().catch((error) => {
  console.error('Failed to start Valerian Events server:', error);
  process.exit(1);
});
