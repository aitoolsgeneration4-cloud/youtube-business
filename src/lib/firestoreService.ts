import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  BusinessInfo,
  BusinessPromoRecord,
  ChannelItem,
  DownloadRecord,
  GenerationRecord,
  PaymentRecord,
  PlanDefinition,
  PlanTier,
  ProjectRecord,
  SiteContentConfig,
  UserProfile,
} from '../types';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'aitoolsgeneration4@gmail.com';

function clip(val: string | undefined, max: number): string {
  return (val || '').trim().slice(0, max);
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function getOrCreateUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
}): Promise<UserProfile> {
  const path = `users/${params.uid}`;
  try {
    const ref = doc(db, 'users', params.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const isAdminEmail = params.email === BOOTSTRAPPED_ADMIN_EMAIL;
    const payload = {
      uid: params.uid,
      email: clip(params.email, 254),
      displayName: clip(params.displayName || params.email.split('@')[0], 120) || 'Creator',
      photoURL: clip(params.photoURL, 500),
      role: isAdminEmail ? 'admin' : 'user',
      plan: isAdminEmail ? 'business' : 'free',
      status: 'active',
      generationsUsed: 0,
      businessName: '',
      businessCategory: '',
      targetAudience: '',
      country: '',
      language: 'English',
      channelDescription: '',
      productsOrServices: '',
      brandColors: '#0A0A0A, #FFFFFF, #DC2626',
      contentType: '',
      marketingGoals: '',
      youtubeChannelTitle: '',
      youtubeChannelId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    const created = await getDoc(ref);
    return created.data() as UserProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateBusinessProfile(
  uid: string,
  data: Partial<BusinessInfo> & {
    displayName?: string;
    youtubeChannelTitle?: string;
    youtubeChannelId?: string;
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const updatePayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (data.displayName !== undefined) updatePayload.displayName = clip(data.displayName, 120) || 'Creator';
    if (data.businessName !== undefined) updatePayload.businessName = clip(data.businessName, 160);
    if (data.businessCategory !== undefined) updatePayload.businessCategory = clip(data.businessCategory, 120);
    if (data.targetAudience !== undefined) updatePayload.targetAudience = clip(data.targetAudience, 400);
    if (data.country !== undefined) updatePayload.country = clip(data.country, 80);
    if (data.language !== undefined) updatePayload.language = clip(data.language, 80);
    if (data.channelDescription !== undefined) updatePayload.channelDescription = clip(data.channelDescription, 1500);
    if (data.productsOrServices !== undefined) updatePayload.productsOrServices = clip(data.productsOrServices, 1000);
    if (data.brandColors !== undefined) updatePayload.brandColors = clip(data.brandColors, 120);
    if (data.contentType !== undefined) updatePayload.contentType = clip(data.contentType, 160);
    if (data.marketingGoals !== undefined) updatePayload.marketingGoals = clip(data.marketingGoals, 600);
    if (data.youtubeChannelTitle !== undefined) updatePayload.youtubeChannelTitle = clip(data.youtubeChannelTitle, 160);
    if (data.youtubeChannelId !== undefined) updatePayload.youtubeChannelId = clip(data.youtubeChannelId, 128);

    await updateDoc(doc(db, 'users', uid), updatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function incrementUserGenerationCount(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      generationsUsed: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Projects
export async function listUserProjects(uid: string): Promise<ProjectRecord[]> {
  const path = 'projects';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveProject(params: {
  ownerId: string;
  title: string;
  toolId: string;
  category: string;
  status?: ProjectRecord['status'];
  content: string;
}): Promise<string> {
  const id = makeDocId('proj');
  const path = `projects/${id}`;
  try {
    await setDoc(doc(db, 'projects', id), {
      ownerId: params.ownerId,
      title: clip(params.title, 200) || 'Untitled Project',
      toolId: clip(params.toolId, 80) || 'general',
      category: clip(params.category, 80) || 'General',
      status: params.status || 'draft',
      content: clip(params.content, 25000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateProjectStatus(id: string, status: ProjectRecord['status']): Promise<void> {
  const path = `projects/${id}`;
  try {
    await updateDoc(doc(db, 'projects', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteProject(id: string): Promise<void> {
  const path = `projects/${id}`;
  try {
    await deleteDoc(doc(db, 'projects', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Generations History
export async function recordGeneration(params: {
  ownerId: string;
  toolId: string;
  toolName: string;
  promptSummary: string;
  outputText: string;
  imageUrl?: string;
  provider: string;
}): Promise<string> {
  const id = makeDocId('gen');
  const path = `generations/${id}`;
  try {
    const safeImg =
      params.imageUrl && params.imageUrl.length <= 2000 && !params.imageUrl.startsWith('data:')
        ? params.imageUrl
        : '';
    await setDoc(doc(db, 'generations', id), {
      ownerId: params.ownerId,
      toolId: clip(params.toolId, 80),
      toolName: clip(params.toolName, 120),
      promptSummary: clip(params.promptSummary, 500),
      outputText: clip(params.outputText, 25000),
      ...(safeImg ? { imageUrl: safeImg } : {}),
      provider: clip(params.provider, 80) || 'gemini',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listUserGenerations(uid: string): Promise<GenerationRecord[]> {
  const path = 'generations';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GenerationRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function deleteGeneration(id: string): Promise<void> {
  const path = `generations/${id}`;
  try {
    await deleteDoc(doc(db, 'generations', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Download History
export async function recordDownload(params: {
  ownerId: string;
  title: string;
  format: string;
  sourceTool: string;
}): Promise<string> {
  const id = makeDocId('dl');
  const path = `downloads/${id}`;
  try {
    await setDoc(doc(db, 'downloads', id), {
      ownerId: params.ownerId,
      title: clip(params.title, 200) || 'Export',
      format: clip(params.format, 40) || 'TXT',
      sourceTool: clip(params.sourceTool, 80) || 'studio',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listUserDownloads(uid: string): Promise<DownloadRecord[]> {
  const path = 'downloads';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DownloadRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// Channel Management Items
export async function listChannelItems(uid: string): Promise<ChannelItem[]> {
  const path = 'channelItems';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChannelItem, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createChannelItem(params: {
  ownerId: string;
  title: string;
  description?: string;
  tags?: string;
  thumbnailUrl?: string;
  status?: ChannelItem['status'];
  scheduledDate?: string;
  visibility?: ChannelItem['visibility'];
  youtubeVideoId?: string;
}): Promise<string> {
  const id = makeDocId('ch');
  const path = `channelItems/${id}`;
  try {
    const safeThumb =
      params.thumbnailUrl && params.thumbnailUrl.length <= 2000 && !params.thumbnailUrl.startsWith('data:')
        ? params.thumbnailUrl
        : '';
    await setDoc(doc(db, 'channelItems', id), {
      ownerId: params.ownerId,
      title: clip(params.title, 160) || 'Untitled Video',
      description: clip(params.description, 5000),
      tags: clip(params.tags, 1000),
      ...(safeThumb ? { thumbnailUrl: safeThumb } : {}),
      status: params.status || 'idea',
      scheduledDate: clip(params.scheduledDate, 40),
      visibility: params.visibility || 'private',
      youtubeVideoId: clip(params.youtubeVideoId, 64),
      views: 0,
      ctr: 0,
      watchTimeHours: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateChannelItem(
  id: string,
  updates: Partial<Omit<ChannelItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `channelItems/${id}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.title !== undefined) payload.title = clip(updates.title, 160) || 'Untitled Video';
    if (updates.description !== undefined) payload.description = clip(updates.description, 5000);
    if (updates.tags !== undefined) payload.tags = clip(updates.tags, 1000);
    if (updates.thumbnailUrl !== undefined && !updates.thumbnailUrl.startsWith('data:')) {
      payload.thumbnailUrl = clip(updates.thumbnailUrl, 2000);
    }
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.scheduledDate !== undefined) payload.scheduledDate = clip(updates.scheduledDate, 40);
    if (updates.visibility !== undefined) payload.visibility = updates.visibility;
    if (updates.youtubeVideoId !== undefined) payload.youtubeVideoId = clip(updates.youtubeVideoId, 64);
    if (updates.views !== undefined) payload.views = Math.max(0, Math.round(updates.views));
    if (updates.ctr !== undefined) payload.ctr = Math.min(100, Math.max(0, Number(updates.ctr)));
    if (updates.watchTimeHours !== undefined) payload.watchTimeHours = Math.max(0, Number(updates.watchTimeHours));
    await updateDoc(doc(db, 'channelItems', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteChannelItem(id: string): Promise<void> {
  const path = `channelItems/${id}`;
  try {
    await deleteDoc(doc(db, 'channelItems', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Business Promos
export async function saveBusinessPromo(params: {
  ownerId: string;
  businessName: string;
  ctaType: string;
  headline: string;
  caption: string;
  productDescription: string;
  hashtags: string;
}): Promise<string> {
  const id = makeDocId('promo');
  const path = `businessPromos/${id}`;
  try {
    await setDoc(doc(db, 'businessPromos', id), {
      ownerId: params.ownerId,
      businessName: clip(params.businessName, 160) || 'My Business',
      ctaType: clip(params.ctaType, 60) || 'Learn More',
      headline: clip(params.headline, 200) || 'Campaign Headline',
      caption: clip(params.caption, 3000),
      productDescription: clip(params.productDescription, 3000),
      hashtags: clip(params.hashtags, 600),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listBusinessPromos(uid: string): Promise<BusinessPromoRecord[]> {
  const path = 'businessPromos';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BusinessPromoRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// Site Config (Public read, Admin write)
export async function getSiteConfigDoc<T>(docId: string): Promise<T | null> {
  const path = `siteConfig/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'siteConfig', docId));
    if (!snap.exists()) return null;
    const data = snap.data() as { payload?: T };
    return data.payload ?? null;
  } catch {
    return null;
  }
}

export async function saveSiteConfigDoc(docId: string, payload: Record<string, unknown>): Promise<void> {
  const path = `siteConfig/${docId}`;
  try {
    await setDoc(doc(db, 'siteConfig', docId), {
      key: docId,
      payload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// Admin operations
export async function adminListUsers(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function adminUpdateUser(
  uid: string,
  updates: { status?: 'active' | 'blocked'; plan?: PlanTier; role?: 'user' | 'admin' }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminListAllGenerations(): Promise<GenerationRecord[]> {
  const path = 'generations';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GenerationRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function adminListPayments(): Promise<PaymentRecord[]> {
  const path = 'paymentRecords';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function adminCreatePaymentRecord(params: {
  ownerId: string;
  userEmail: string;
  planId: PlanTier;
  amountCents: number;
  currency: string;
  provider: string;
  status: PaymentRecord['status'];
}): Promise<string> {
  const id = makeDocId('pay');
  const path = `paymentRecords/${id}`;
  try {
    await setDoc(doc(db, 'paymentRecords', id), {
      ownerId: clip(params.ownerId, 128),
      userEmail: clip(params.userEmail, 254),
      planId: params.planId,
      amountCents: Math.max(0, Math.round(params.amountCents)),
      currency: clip(params.currency, 10) || 'USD',
      provider: clip(params.provider, 60) || 'Manual Invoice',
      status: params.status,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export type { PlanDefinition, SiteContentConfig };
