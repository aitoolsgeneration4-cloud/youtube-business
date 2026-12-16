import { auth } from './firebase';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to perform this action.');
  }
  const token = await user.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
  };
}

export interface AIStatusResponse {
  activeTextProvider: 'gemini' | 'openai-compatible';
  activeImageProvider: 'pollinations' | 'huggingface' | 'gemini-image';
  providers: {
    gemini: { configured: boolean; model: string; tier: string };
    openaiCompatible: { configured: boolean; model: string; tier: string };
    pollinations: { configured: boolean; model: string; tier: string };
    huggingface: { configured: boolean; model: string; tier: string };
    geminiImage: { configured: boolean; model: string; tier: string };
  };
  integrations: {
    youtubeOAuth: boolean;
    stripePayments: boolean;
  };
}

export async function fetchAIStatus(): Promise<AIStatusResponse> {
  const res = await fetch('/api/ai/status');
  if (!res.ok) throw new Error('Unable to load server provider status.');
  return res.json();
}

export async function generateAIText(payload: {
  toolId: string;
  systemInstruction: string;
  prompt: string;
  preferredProvider?: 'gemini' | 'openai-compatible';
}): Promise<{ text: string; provider: string; model: string }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/generate', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'AI generation failed.');
  }
  return data;
}

export async function generateAIImage(payload: {
  prompt: string;
  aspectRatio: '16:9' | '1:1' | '4:3' | '9:16';
  provider?: 'pollinations' | 'huggingface' | 'gemini-image';
}): Promise<{ imageDataUrl: string; provider: string; model: string }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/generate-image', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Image generation failed.');
  }
  return data;
}

export async function fetchYouTubeStatus(): Promise<{
  configured: boolean;
  redirectUri: string;
  scopes: string[];
}> {
  const res = await fetch('/api/youtube/status');
  return res.json();
}

export async function fetchYouTubeAuthUrl(): Promise<{ url: string }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/youtube/auth-url', { headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'YouTube OAuth not configured.');
  return data;
}

export async function fetchYouTubeChannelInfo(accessToken: string) {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/youtube/channel', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ accessToken }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to load YouTube channel.');
  return data;
}

export async function publishVideoToYouTube(formData: FormData): Promise<{
  published: boolean;
  videoId?: string;
  watchUrl?: string;
  error?: string;
}> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/youtube/publish', {
    method: 'POST',
    headers,
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'YouTube upload did not complete.');
  }
  return data;
}

export async function fetchPaymentStatus(): Promise<{
  configured: boolean;
  provider: string;
  message: string;
}> {
  const res = await fetch('/api/payments/status');
  return res.json();
}

export async function createStripeCheckout(planId: 'pro' | 'business'): Promise<{ url: string }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/payments/create-checkout', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ planId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Checkout unavailable.');
  return data;
}

export async function updateServerProviders(payload: {
  activeTextProvider: 'gemini' | 'openai-compatible';
  activeImageProvider: 'pollinations' | 'huggingface' | 'gemini-image';
}) {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/admin/providers', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update AI provider configuration.');
  return data;
}
