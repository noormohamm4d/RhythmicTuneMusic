import { useEffect } from 'react';
import { LogOut, X } from 'lucide-react';
import type { User } from 'firebase/auth';

interface AuthModalProps {
  isOpen: boolean;
  user: User | null;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSignIn: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
}

export function AuthModal({
  isOpen,
  user,
  busy,
  error,
  onClose,
  onSignIn,
  onSignOut,
}: AuthModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-[#16181F] border border-white/10 rounded-2xl p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <h2 id="auth-modal-title" className="font-display text-lg font-semibold text-[#F4F4F6]">
            {user ? 'Your Account' : 'Sign in to RhythmicTunes'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-[#9BA1AE] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3.5">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User avatar'}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 rounded-full border border-white/15 object-cover"
                />
              ) : (
                <div className="h-12 w-12 rounded-full bg-[#E5953A]/20 border border-[#E5953A]/40 flex items-center justify-center font-display font-semibold text-[#F2AD58]">
                  {(user.displayName || user.email || 'U')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#F4F4F6] truncate">
                  {user.displayName || 'RhythmicTunes Listener'}
                </p>
                <p className="text-xs text-[#9BA1AE] truncate">{user.email}</p>
              </div>
            </div>

            <p className="text-xs text-[#9BA1AE] leading-relaxed">
              Your uploaded songs and custom playlists are synced in real time to your private
              Firebase Firestore library.
            </p>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm font-medium text-[#C8CDD8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                Done
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await onSignOut();
                  onClose();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/15 text-sm font-medium text-[#F4F4F6] hover:bg-white/10 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{busy ? 'Signing out...' : 'Sign out'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-[#9BA1AE] leading-relaxed">
              Sign in with Google to save your custom playlists and uploaded tracks to the cloud
              and access them from any device. You can also keep listening as a guest with local
              browser storage.
            </p>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                const ok = await onSignIn();
                if (ok) onClose();
              }}
              className="w-full py-3 px-4 rounded-xl bg-[#E5953A] hover:bg-[#F2AD58] text-[#111215] text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Opening Google Sign-In...' : 'Continue with Google'}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-medium text-[#9BA1AE] hover:text-[#F4F4F6] transition-colors cursor-pointer"
            >
              Continue as Guest
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
