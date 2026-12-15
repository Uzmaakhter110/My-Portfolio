import { useEffect, useState } from "react";
import { X, Lock, Loader2, AlertCircle } from "lucide-react";
import type { PortfolioProject, TargetEmployer } from "../data/projects";

interface OwnerUnlockModalProps {
  open: boolean;
  onClose: () => void;
  onUnlocked: (
    ownerToken: string,
    hiddenProjects: PortfolioProject[],
    targetEmployers: TargetEmployer[]
  ) => void;
}

export function OwnerUnlockModal({
  open,
  onClose,
  onUnlocked,
}: OwnerUnlockModalProps) {
  const [passcode, setPasscode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!passcode.trim() || loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/owner/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to verify owner access.");
      }
      setPasscode("");
      onUnlocked(
        data.ownerToken as string,
        data.hiddenProjects as PortfolioProject[],
        (data.targetEmployers ?? []) as TargetEmployer[]
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-unlock-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[#71717A]">Private Portfolio Vault</p>
            <h2
              id="owner-unlock-title"
              className="font-display text-xl font-semibold text-[#09090B]"
            >
              Owner Access
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close owner modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#09090B] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-[#52525B]">
          Enter your private owner passcode configured in{" "}
          <span className="font-mono text-xs text-[#09090B]">OWNER_ACCESS_CODE</span> to
          view your 4 hidden draft projects and private build roadmaps.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="owner-passcode" className="text-xs font-medium text-[#52525B]">
              Owner Passcode
            </label>
            <input
              id="owner-passcode"
              type="password"
              autoFocus
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter private passcode"
              className="w-full rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm text-[#09090B] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-xs font-medium text-[#52525B] hover:text-[#09090B] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !passcode.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#09090B] px-4 py-2 text-xs font-medium text-white hover:bg-[#2563EB] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Verifying
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  Unlock Owner Mode
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
