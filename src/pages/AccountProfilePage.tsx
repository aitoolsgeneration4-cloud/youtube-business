import React, { useState } from 'react';
import { Check, KeyRound } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { updateBusinessProfile } from '../lib/firestoreService';

export function AccountProfilePage() {
  const { firebaseUser, profile, refreshProfile, sendPasswordReset } = useAuth();
  const { navigate } = useRouter();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !displayName.trim()) return;
    setSaving(true);
    setNotice(null);
    await updateBusinessProfile(firebaseUser.uid, { displayName: displayName.trim() });
    await refreshProfile();
    setSaving(false);
    setNotice('Display name updated.');
  };

  const handleResetPassword = async () => {
    if (!firebaseUser?.email) return;
    await sendPasswordReset(firebaseUser.email);
    setNotice(`Password reset email sent to ${firebaseUser.email}.`);
  };

  return (
    <SidebarLayout title="Account Settings" breadcrumb="TubeBusiness AI Studio / Account">
      <div className="max-w-2xl space-y-6">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 space-y-4">
          <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
            User Account Details
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-xs text-neutral-500">Email</div>
              <div className="font-medium text-neutral-950 dark:text-white mt-0.5">
                {firebaseUser?.email}
              </div>
            </div>
            <div>
              <div className="text-xs text-neutral-500">Subscription & Role</div>
              <div className="font-mono text-xs mt-1">
                {(profile?.plan || 'free').toUpperCase()} · {(profile?.role || 'user').toUpperCase()} · {(profile?.status || 'active').toUpperCase()}
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveName} className="pt-2 space-y-3">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
              />
            </div>

            {notice && (
              <div className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                {notice}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 rounded-lg"
              >
                {saving ? 'Saving...' : 'Save Account Name'}
              </button>
              <button
                type="button"
                onClick={handleResetPassword}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Send Password Reset Email
              </button>
              <button
                type="button"
                onClick={() => navigate('/business-profile')}
                className="px-4 py-2 text-xs font-medium text-red-600 hover:underline"
              >
                Edit Business Profile →
              </button>
            </div>
          </form>
        </div>
      </div>
    </SidebarLayout>
  );
}
