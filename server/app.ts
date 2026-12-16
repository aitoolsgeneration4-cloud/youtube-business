import express, { Request, Response, NextFunction } from 'express';
import { GoogleGenAI } from '@google/genai';
import multer from 'multer';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import fs from 'fs';
import path from 'path';

// Load Firebase projectId safely for ID token verification (no IAM required)
let firebaseProjectId = process.env.FIREBASE_PROJECT_ID || '';
try {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    if (raw.projectId && raw.projectId !== 'remixed-project-id') {
      firebaseProjectId = raw.projectId;
    }
  }
} catch {
  // Ignore if config file is absent in custom deployments
}

const adminApp = getApps().length
  ? getApp()
  : initializeApp(firebaseProjectId ? { projectId: firebaseProjectId } : {});
const adminAuth = getAuth(adminApp);

const BOOTSTRAPPED_ADMIN_EMAIL = 'aitoolsgeneration4@gmail.com';

interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    emailVerified?: boolean;
  };
}

let activeTextProviderOverride: 'gemini' | 'openai-compatible' = 'gemini';
let activeImageProviderOverride: 'pollinations' | 'huggingface' | 'gemini-image' = 'pollinations';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function verifyFirebaseToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified,
    };
    next();
  } catch (err) {
    res.status(401).json({
      error: 'Invalid or expired authentication token.',
      details: err instanceof Error ? err.message : 'Token verification failed',
    });
  }
}

function verifyAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user?.email || !req.user.emailVerified) {
    res.status(403).json({ error: 'Verified administrator account required.' });
    return;
  }
  if (req.user.email !== BOOTSTRAPPED_ADMIN_EMAIL) {
    res.status(403).json({ error: 'Administrator privileges required for this route.' });
    return;
  }
  next();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 150 * 1024 * 1024 },
});

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'TubeBusiness AI Studio' });
  });

  // Public integration availability status (never exposes secrets)
  app.get('/api/ai/status', (_req, res) => {
    const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim() && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
    const openaiConfigured = Boolean(process.env.OPENAI_API_KEY?.trim());
    const hfConfigured = Boolean(process.env.HUGGINGFACE_API_KEY?.trim());
    const youtubeConfigured = Boolean(process.env.YOUTUBE_CLIENT_ID?.trim() && process.env.YOUTUBE_CLIENT_SECRET?.trim());
    const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY?.trim());

    res.json({
      activeTextProvider: activeTextProviderOverride,
      activeImageProvider: activeImageProviderOverride,
      providers: {
        gemini: { configured: geminiConfigured, model: 'gemini-4-hydrogen', tier: 'Free-tier compatible' },
        openaiCompatible: { configured: openaiConfigured, model: process.env.OPENAI_MODEL || 'gpt-4o-mini', tier: 'Custom API key' },
        pollinations: { configured: true, model: 'flux', tier: 'Free public image endpoint (no key required)' },
        huggingface: { configured: hfConfigured, model: 'FLUX.1-schnell', tier: 'Free-tier HF token' },
        geminiImage: { configured: geminiConfigured, model: 'gemini-3.1-flash-lite-image', tier: 'Requires billing-enabled Gemini key' },
      },
      integrations: {
        youtubeOAuth: youtubeConfigured,
        stripePayments: stripeConfigured,
      },
    });
  });

  // Server-side AI text generation (replaceable provider architecture)
  app.post('/api/ai/generate', verifyFirebaseToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { toolId, systemInstruction, prompt, preferredProvider } = req.body as {
        toolId?: string;
        systemInstruction?: string;
        prompt?: string;
        preferredProvider?: 'gemini' | 'openai-compatible';
      };

      if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 2) {
        res.status(400).json({ error: 'Please provide a valid prompt or topic before generating.' });
        return;
      }

      const provider = preferredProvider || activeTextProviderOverride;

      if (provider === 'openai-compatible') {
        const openaiKey = process.env.OPENAI_API_KEY?.trim();
        const baseUrl = (process.env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(/\/$/, '');
        if (!openaiKey) {
          res.status(503).json({
            error: 'OpenAI-compatible provider is selected, but OPENAI_API_KEY is not configured on the server.',
            requiresSetup: 'OPENAI_API_KEY',
          });
          return;
        }
        const upstream = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
            messages: [
              ...(systemInstruction ? [{ role: 'system', content: systemInstruction }] : []),
              { role: 'user', content: prompt.slice(0, 12000) },
            ],
          }),
        });
        const data = await upstream.json() as { choices?: { message?: { content?: string } }[]; error?: { message?: string } };
        if (!upstream.ok) {
          res.status(upstream.status).json({ error: data.error?.message || 'Upstream OpenAI-compatible request failed.' });
          return;
        }
        const text = data.choices?.[0]?.message?.content?.trim();
        if (!text) {
          res.status(502).json({ error: 'Provider returned an empty response.' });
          return;
        }
        res.json({ text, provider: 'openai-compatible', model: process.env.OPENAI_MODEL || 'gpt-4o-mini', toolId });
        return;
      }

      // Default: Gemini Free-tier compatible Interactions API (gemini-4-hydrogen)
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets (free tier available) or switch to another configured AI provider.',
          requiresSetup: 'GEMINI_API_KEY',
        });
        return;
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt.slice(0, 12000),
        system_instruction:
          systemInstruction ||
          'You are an expert YouTube strategist, scriptwriter, and digital marketing consultant. Return clear, well-structured, ready-to-use output.',
        store: false,
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'AI service returned an empty output. Please refine your prompt and try again.' });
        return;
      }

      res.json({
        text,
        provider: 'gemini',
        model: 'gemini-4-hydrogen',
        toolId: toolId || 'general',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'AI generation failed';
      const status = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
        ? 429
        : msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')
        ? 403
        : 500;
      res.status(status).json({
        error:
          status === 403
            ? 'Gemini API key rejected or invalid. Check GEMINI_API_KEY in Settings > Secrets.'
            : status === 429
            ? 'AI rate limit or quota reached. Wait a moment or check your provider quota.'
            : msg,
      });
    }
  });

  // Server-side AI Image Generation (replaceable provider architecture; never fakes images)
  app.post('/api/ai/generate-image', verifyFirebaseToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { prompt, aspectRatio, provider } = req.body as {
        prompt?: string;
        aspectRatio?: '16:9' | '1:1' | '4:3' | '9:16';
        provider?: 'pollinations' | 'huggingface' | 'gemini-image';
      };

      if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 3) {
        res.status(400).json({ error: 'Please enter an image description before generating.' });
        return;
      }

      const selected = provider || activeImageProviderOverride;
      const ratio = aspectRatio || '16:9';
      const dimensions =
        ratio === '1:1'
          ? { width: 1024, height: 1024 }
          : ratio === '9:16'
          ? { width: 720, height: 1280 }
          : ratio === '4:3'
          ? { width: 1024, height: 768 }
          : { width: 1280, height: 720 };

      if (selected === 'gemini-image') {
        const ai = getGeminiClient();
        if (!ai) {
          res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.', requiresSetup: 'GEMINI_API_KEY' });
          return;
        }
        const interaction = await ai.interactions.create({
          model: 'gemini-3.1-flash-lite-image',
          input: prompt.slice(0, 1500),
          response_format: {
            type: 'image',
            aspect_ratio: ratio,
          },
          store: false,
        });
        const img = interaction.output_image;
        if (!img?.data) {
          res.status(502).json({ error: 'Gemini image model did not return image data.' });
          return;
        }
        const mimeType = img.mime_type || 'image/png';
        res.json({
          imageDataUrl: `data:${mimeType};base64,${img.data}`,
          provider: 'gemini-image',
          model: 'gemini-3.1-flash-lite-image',
        });
        return;
      }

      if (selected === 'huggingface') {
        const hfKey = process.env.HUGGINGFACE_API_KEY?.trim();
        if (!hfKey) {
          res.status(503).json({
            error: 'Hugging Face provider selected, but HUGGINGFACE_API_KEY is not configured on the server.',
            requiresSetup: 'HUGGINGFACE_API_KEY',
          });
          return;
        }
        const upstream = await fetch('https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${hfKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ inputs: prompt.slice(0, 1000) }),
        });
        if (!upstream.ok) {
          const text = await upstream.text();
          res.status(upstream.status).json({ error: `Hugging Face image error: ${text.slice(0, 200)}` });
          return;
        }
        const buf = Buffer.from(await upstream.arrayBuffer());
        const mimeType = upstream.headers.get('content-type') || 'image/jpeg';
        res.json({
          imageDataUrl: `data:${mimeType};base64,${buf.toString('base64')}`,
          provider: 'huggingface',
          model: 'FLUX.1-schnell',
        });
        return;
      }

      // Default free provider: Pollinations (no API key required)
      const encoded = encodeURIComponent(prompt.slice(0, 800));
      const url = `https://image.pollinations.ai/prompt/${encoded}?width=${dimensions.width}&height=${dimensions.height}&nologo=true&seed=${Date.now() % 100000}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 25000);
      try {
        const upstream = await fetch(url, { signal: controller.signal });
        clearTimeout(timeout);
        if (!upstream.ok) {
          res.status(502).json({
            error: `Free image service returned HTTP ${upstream.status}. You can switch providers or use the local Canvas Studio composer below.`,
          });
          return;
        }
        const contentType = upstream.headers.get('content-type') || 'image/jpeg';
        if (!contentType.startsWith('image/')) {
          res.status(502).json({ error: 'Free image service did not return a valid image payload.' });
          return;
        }
        const buf = Buffer.from(await upstream.arrayBuffer());
        res.json({
          imageDataUrl: `data:${contentType};base64,${buf.toString('base64')}`,
          provider: 'pollinations',
          model: 'flux-free',
        });
      } catch (fetchErr) {
        clearTimeout(timeout);
        res.status(504).json({
          error:
            fetchErr instanceof Error && fetchErr.name === 'AbortError'
              ? 'Free image generation service timed out. Try again or compose directly in Thumbnail Canvas Studio.'
              : 'Free image generation service is currently unreachable. Use Thumbnail Canvas Studio or configure Hugging Face / Gemini Image.',
        });
      }
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Image generation failed.' });
    }
  });

  // YouTube OAuth integration status & endpoints (never asks for YouTube passwords)
  app.get('/api/youtube/status', (_req, res) => {
    const clientId = process.env.YOUTUBE_CLIENT_ID?.trim();
    const clientSecret = process.env.YOUTUBE_CLIENT_SECRET?.trim();
    const appUrl = (process.env.APP_URL?.trim() || '').replace(/\/$/, '');
    res.json({
      configured: Boolean(clientId && clientSecret),
      redirectUri: appUrl ? `${appUrl}/api/youtube/callback` : '/api/youtube/callback',
      scopes: [
        'https://www.googleapis.com/auth/youtube.readonly',
        'https://www.googleapis.com/auth/youtube.upload',
      ],
    });
  });

  app.get('/api/youtube/auth-url', verifyFirebaseToken, (req, res) => {
    const clientId = process.env.YOUTUBE_CLIENT_ID?.trim();
    const appUrl = (process.env.APP_URL?.trim() || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    if (!clientId || !process.env.YOUTUBE_CLIENT_SECRET?.trim()) {
      res.status(412).json({
        configured: false,
        error: 'YouTube Data API OAuth credentials (YOUTUBE_CLIENT_ID & YOUTUBE_CLIENT_SECRET) are not configured.',
      });
      return;
    }
    const redirectUri = `${appUrl}/api/youtube/callback`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/youtube.upload',
      access_type: 'offline',
      prompt: 'consent',
    });
    res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` });
  });

  app.get('/api/youtube/callback', async (req, res) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const clientId = process.env.YOUTUBE_CLIENT_ID?.trim();
    const clientSecret = process.env.YOUTUBE_CLIENT_SECRET?.trim();
    const appUrl = (process.env.APP_URL?.trim() || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    if (!code || !clientId || !clientSecret) {
      res.redirect('/channel?youtube_error=oauth_not_configured');
      return;
    }
    try {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: `${appUrl}/api/youtube/callback`,
          grant_type: 'authorization_code',
        }),
      });
      const tokenJson = (await tokenRes.json()) as { access_token?: string; error_description?: string };
      if (!tokenRes.ok || !tokenJson.access_token) {
        res.redirect(`/channel?youtube_error=${encodeURIComponent(tokenJson.error_description || 'token_exchange_failed')}`);
        return;
      }
      res.redirect(`/channel#yt_token=${encodeURIComponent(tokenJson.access_token)}`);
    } catch {
      res.redirect('/channel?youtube_error=network_error');
    }
  });

  app.post('/api/youtube/channel', verifyFirebaseToken, async (req, res) => {
    const { accessToken } = req.body as { accessToken?: string };
    if (!accessToken) {
      res.status(400).json({ error: 'Missing YouTube OAuth access token.' });
      return;
    }
    try {
      const ytRes = await fetch(
        'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true',
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const data = await ytRes.json();
      if (!ytRes.ok) {
        res.status(ytRes.status).json({ error: data.error?.message || 'Failed to fetch YouTube channel.' });
        return;
      }
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'YouTube API error.' });
    }
  });

  app.post('/api/youtube/publish', verifyFirebaseToken, upload.single('video'), async (req, res) => {
    const { title, description, tags, visibility, youtubeAccessToken } = req.body as {
      title?: string;
      description?: string;
      tags?: string;
      visibility?: 'public' | 'unlisted' | 'private';
      youtubeAccessToken?: string;
    };

    if (!title?.trim()) {
      res.status(400).json({ error: 'Video title is required.' });
      return;
    }

    if (!process.env.YOUTUBE_CLIENT_ID?.trim() || !process.env.YOUTUBE_CLIENT_SECRET?.trim()) {
      res.status(412).json({
        published: false,
        error:
          'YouTube Data API OAuth credentials are not configured on the server. Use the Manual Upload Package workflow below to export your metadata and thumbnail for YouTube Studio.',
      });
      return;
    }

    if (!youtubeAccessToken) {
      res.status(401).json({
        published: false,
        error: 'Connect your YouTube channel via OAuth before publishing directly.',
      });
      return;
    }

    if (!req.file) {
      res.status(400).json({
        published: false,
        error: 'Please select a video file to upload to YouTube.',
      });
      return;
    }

    try {
      const metadata = {
        snippet: {
          title: title.slice(0, 100),
          description: (description || '').slice(0, 5000),
          tags: (tags || '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
            .slice(0, 30),
        },
        status: {
          privacyStatus: visibility || 'private',
        },
      };

      const boundary = 'tubebusiness_boundary_' + Date.now();
      const metaPart =
        `--${boundary}\r\n` +
        `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
        `${JSON.stringify(metadata)}\r\n` +
        `--${boundary}\r\n` +
        `Content-Type: ${req.file.mimetype || 'video/mp4'}\r\n\r\n`;
      const endPart = `\r\n--${boundary}--`;

      const bodyBuffer = Buffer.concat([
        Buffer.from(metaPart, 'utf-8'),
        req.file.buffer,
        Buffer.from(endPart, 'utf-8'),
      ]);

      const ytUpload = await fetch(
        'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=multipart&part=snippet,status',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${youtubeAccessToken}`,
            'Content-Type': `multipart/related; boundary=${boundary}`,
          },
          body: bodyBuffer,
        }
      );

      const ytResult = (await ytUpload.json()) as { id?: string; error?: { message?: string } };
      if (!ytUpload.ok || !ytResult.id) {
        res.status(ytUpload.status || 502).json({
          published: false,
          error: ytResult.error?.message || 'YouTube API rejected the upload.',
        });
        return;
      }

      res.json({
        published: true,
        videoId: ytResult.id,
        watchUrl: `https://www.youtube.com/watch?v=${ytResult.id}`,
      });
    } catch (err) {
      res.status(500).json({
        published: false,
        error: err instanceof Error ? err.message : 'Failed to upload video to YouTube.',
      });
    }
  });

  // Payment checkout readiness (never simulates successful payments)
  app.get('/api/payments/status', (_req, res) => {
    const configured = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
    res.json({
      configured,
      provider: 'Stripe',
      message: configured
        ? 'Stripe Checkout is active.'
        : 'Live billing is awaiting STRIPE_SECRET_KEY configuration. No simulated charges will be processed.',
    });
  });

  app.post('/api/payments/create-checkout', verifyFirebaseToken, async (req: AuthenticatedRequest, res: Response) => {
    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
    const { planId } = req.body as { planId?: 'pro' | 'business' };

    if (!stripeKey) {
      res.status(503).json({
        configured: false,
        error:
          'Payment provider credentials (STRIPE_SECRET_KEY) are not configured on the server. Upgrade requests cannot be charged until live payment credentials are set.',
      });
      return;
    }

    if (planId !== 'pro' && planId !== 'business') {
      res.status(400).json({ error: 'Invalid subscription plan selected.' });
      return;
    }

    const appUrl = (process.env.APP_URL?.trim() || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const amountCents = planId === 'pro' ? '1900' : '4900';
    const planLabel = planId === 'pro' ? 'TubeBusiness Pro Plan' : 'TubeBusiness Business Plan';

    try {
      const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          mode: 'subscription',
          'line_items[0][price_data][currency]': 'usd',
          'line_items[0][price_data][product_data][name]': planLabel,
          'line_items[0][price_data][unit_amount]': amountCents,
          'line_items[0][price_data][recurring][interval]': 'month',
          'line_items[0][quantity]': '1',
          success_url: `${appUrl}/pricing?checkout=success`,
          cancel_url: `${appUrl}/pricing?checkout=cancelled`,
          customer_email: req.user?.email || '',
          client_reference_id: req.user?.uid || '',
        }),
      });
      const session = (await stripeRes.json()) as { url?: string; error?: { message?: string } };
      if (!stripeRes.ok || !session.url) {
        res.status(502).json({ error: session.error?.message || 'Stripe checkout initialization failed.' });
        return;
      }
      res.json({ url: session.url });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Payment error.' });
    }
  });

  // Server-side Admin provider settings (protected by Firebase ID token + Admin verification)
  app.post('/api/admin/providers', verifyFirebaseToken, verifyAdmin, (req: AuthenticatedRequest, res: Response) => {
    const { activeTextProvider, activeImageProvider } = req.body as {
      activeTextProvider?: 'gemini' | 'openai-compatible';
      activeImageProvider?: 'pollinations' | 'huggingface' | 'gemini-image';
    };

    if (activeTextProvider === 'gemini' || activeTextProvider === 'openai-compatible') {
      activeTextProviderOverride = activeTextProvider;
    }
    if (
      activeImageProvider === 'pollinations' ||
      activeImageProvider === 'huggingface' ||
      activeImageProvider === 'gemini-image'
    ) {
      activeImageProviderOverride = activeImageProvider;
    }

    res.json({
      updated: true,
      activeTextProvider: activeTextProviderOverride,
      activeImageProvider: activeImageProviderOverride,
    });
  });

  return app;
}
