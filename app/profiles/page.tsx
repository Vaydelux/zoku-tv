"use client";

import { Suspense, useState, useEffect, useCallback, useTransition, useRef } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useSessionStore } from "@/stores";
import { Plus, Trash2, Edit2, Shield, Sparkles, X, Loader2 } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { BrandShell } from "@/components/BrandShell";
import { AuthThemePicker } from "@/components/AuthThemePicker";
import { ProfileAvatarDisplay } from "@/components/ProfileAvatarDisplay";
import { Toast, type ToastType } from "@/components/Toast";
import { LoadingBanner } from "@/components/LoadingBanner";
import { LoadingButton } from "@/components/LoadingButton";
import { ConfirmDialog } from "@/components/ui/Primitives";
import { usePerfMode } from "@/hooks/usePerfMode";
import {
  PROFILE_MODAL_SPRING,
  PROFILE_REDUCED_TRANSITION,
  getProfileCardMotion,
  getProfileSelectHandoffMs,
} from "@/lib/profile-card-motion";
import {
  DEFAULT_PROFILE_AVATAR,
  DEFAULT_PROFILE_AVATAR_COLOR,
  normalizeProfileAvatarColor,
  profileAvatarSrc,
  randomPremiumAvatarId,
  randomProfileAvatarColor,
  resolveAvatarId,
} from "@/lib/profile-avatars";
import { canAddProfile, MAX_PROFILES } from "@/lib/profile-limits";
import { sanitizeNextPath } from "@/lib/auth-routes";
import { isDirectionalKey, getNextGridFocusIndex } from "@/lib/tv-navigation";

const AvatarPicker = dynamic(
  () => import("@/components/AvatarPicker").then((m) => m.AvatarPicker),
  {
    ssr: false,
    loading: () => (
      <div className="h-40 animate-pulse rounded-xl border border-border-custom bg-background/40" />
    ),
  }
);

type ToastState = {
  message: string;
  type: ToastType;
} | null;

export default function ProfilesPage() {
  return (
    <Suspense
      fallback={
        <BrandShell>
          <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-5 px-4">
            <BrandMark size="lg" pulse />
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        </BrandShell>
      }
    >
      <ProfilesPageContent />
    </Suspense>
  );
}

function ProfilesPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isNavigating, startTransition] = useTransition();
  const { profiles, profilesReady, setProfile, createProfile, deleteProfile, updateProfile } =
    useSessionStore();

  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [selectedAvatarId, setSelectedAvatarId] = useState(DEFAULT_PROFILE_AVATAR.id);
  const [selectedColor, setSelectedColor] = useState<string>(DEFAULT_PROFILE_AVATAR_COLOR);
  const [kidMode, setKidMode] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editProfileId, setEditProfileId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectingProfileId, setSelectingProfileId] = useState<string | null>(null);
  const [deletingProfileId, setDeletingProfileId] = useState<string | null>(null);
  const [confirmDeleteProfile, setConfirmDeleteProfile] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);

  const cardButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectNavTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const { is60FpsActive } = usePerfMode();
  const reduceMotion = Boolean(prefersReducedMotion || is60FpsActive);

  useEffect(() => {
    return () => {
      if (selectNavTimerRef.current !== null) {
        clearTimeout(selectNavTimerRef.current);
        selectNavTimerRef.current = null;
      }
    };
  }, []);

  const showModal = isCreating || isEditing;
  const isBusy =
    isSubmitting || selectingProfileId !== null || deletingProfileId !== null || isNavigating;
  const selectingProfile = profiles.find((profile) => profile.id === selectingProfileId);

  const resetForm = useCallback(() => {
    setNewName("");
    setSelectedAvatarId(randomPremiumAvatarId());
    setSelectedColor(randomProfileAvatarColor());
    setKidMode(false);
    setEditProfileId(null);
    setFormError(null);
  }, []);

  const closeModal = useCallback(() => {
    setIsCreating(false);
    setIsEditing(false);
    setIsSubmitting(false);
    resetForm();
  }, [resetForm]);

  useEffect(() => {
    if (!showModal) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeModal();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showModal, closeModal]);

  const showToast = (message: string, type: ToastType) => {
    setToast({ message, type });
  };

  const handleSelect = (p: (typeof profiles)[number]) => {
    if (isBusy) return;
    setSelectingProfileId(p.id);
    setProfile(p);
    const destination = sanitizeNextPath(searchParams.get("next")) ?? "/home";
    const handoffMs = getProfileSelectHandoffMs(reduceMotion);

    const navigateToDestination = () => {
      startTransition(() => {
        router.push(destination);
      });
    };

    if (handoffMs === 0) {
      navigateToDestination();
      return;
    }

    if (selectNavTimerRef.current !== null) {
      clearTimeout(selectNavTimerRef.current);
    }
    selectNavTimerRef.current = setTimeout(() => {
      selectNavTimerRef.current = null;
      navigateToDestination();
    }, handoffMs);
  };

  const openCreateModal = () => {
    if (!canAddProfile(profiles.length)) {
      showToast(`Maximum of ${MAX_PROFILES} profiles reached. Delete one to add another.`, "error");
      return;
    }
    resetForm();
    setIsCreating(true);
    setIsEditing(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || isSubmitting) return;

    if (!canAddProfile(profiles.length)) {
      const message = `Maximum of ${MAX_PROFILES} profiles reached. Delete one to add another.`;
      setFormError(message);
      showToast(message, "error");
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      const result = await createProfile(
        newName.trim(),
        profileAvatarSrc(selectedAvatarId),
        kidMode,
        selectedColor
      );

      if (!result.success) {
        const message = result.error ?? "Could not create profile. Please try again.";
        setFormError(message);
        showToast(message, "error");
        return;
      }

      closeModal();
      showToast(`"${newName.trim()}" is ready to stream.`, "success");
    } catch {
      const message = "Could not create profile. Please try again.";
      setFormError(message);
      showToast(message, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditOpen = (p: (typeof profiles)[number]) => {
    setEditProfileId(p.id);
    setNewName(p.name);
    const resolved = resolveAvatarId(p.avatar);
    setSelectedAvatarId(resolved === "legacy" ? DEFAULT_PROFILE_AVATAR.id : resolved);
    setSelectedColor(normalizeProfileAvatarColor(p.avatarColor));
    setKidMode(p.kidMode);
    setFormError(null);
    setIsEditing(true);
    setIsCreating(false);
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editProfileId || !newName.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setFormError(null);

    try {
      await updateProfile(editProfileId, {
        name: newName.trim(),
        avatar: profileAvatarSrc(selectedAvatarId),
        avatarColor: selectedColor,
        kidMode,
      });
      closeModal();
      showToast("Profile settings saved.", "success");
    } catch {
      const message = "Could not save profile. Please try again.";
      setFormError(message);
      showToast(message, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteProfile || isBusy) return;
    const { id, name } = confirmDeleteProfile;
    setDeletingProfileId(id);
    try {
      await deleteProfile(id);
      setConfirmDeleteProfile(null);
      showToast(`Profile "${name}" deleted.`, "success");
    } catch (error) {
      console.error("Profile deletion was not completed:", error);
      showToast("Could not fully delete this profile. Check your connection and retry.", "error");
    } finally {
      setDeletingProfileId(null);
    }
  };

  const totalInteractiveCards =
    profiles.length + (canAddProfile(profiles.length) ? 1 : 0);

  const handleCardKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (!isDirectionalKey(e.key)) return;
    e.preventDefault();
    const nextIdx = getNextGridFocusIndex({
      currentIndex: index,
      totalItems: totalInteractiveCards,
      columns: 4,
      key: e.key,
    });
    if (nextIdx >= 0 && cardButtonRefs.current[nextIdx]) {
      cardButtonRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <BrandShell>
      <AuthThemePicker />
      <div className="relative flex min-h-[100dvh] flex-col items-center justify-center px-4 pt-16 pb-8 text-on-surface sm:py-12">
        {(selectingProfileId || isNavigating) && (
          <LoadingBanner
            message={
              selectingProfile
                ? `Opening ${selectingProfile.name}'s portal...`
                : "Loading your streaming dashboard..."
            }
          />
        )}

        {isSubmitting && showModal && (
          <LoadingBanner
            message={isCreating ? "Creating your portal..." : "Saving profile settings..."}
          />
        )}

        {deletingProfileId && <LoadingBanner message="Removing profile..." />}

        <div className="relative z-10 flex w-full max-w-5xl flex-col items-center">
          <div className="dynamic-island-capsule mb-6 inline-flex h-10 items-center gap-2.5 rounded-[var(--radius-control)] px-4 text-xs font-semibold text-white">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            <span>Profile Portals</span>
            <span className="h-3 w-px bg-white/15" aria-hidden="true" />
            <span className="font-mono text-[10px] text-sky-300">
              {profiles.length}/{MAX_PROFILES} Active
            </span>
          </div>

          <div className="mb-4">
            <BrandMark size="md" />
          </div>

          <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-center text-on-surface mb-2">
            Who is watching?
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant text-center mb-8 sm:mb-10 px-2">
            Select a Zoku profile or configure your household portals below.
          </p>

          <motion.div
            layout={!reduceMotion}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={reduceMotion ? PROFILE_REDUCED_TRANSITION : PROFILE_MODAL_SPRING}
            className={`liquid-glass-elevated flex w-full max-w-3xl flex-wrap items-start justify-center gap-6 sm:gap-8 md:gap-10 rounded-[var(--radius-sheet)] p-6 sm:p-10 ${
              isBusy ? "pointer-events-none" : ""
            }`}
          >
            {!profilesReady &&
              Array.from({ length: 2 }, (_, i) => (
                <div key={`skel-${i}`} className="flex flex-col items-center gap-3">
                  <div className="h-24 w-24 animate-pulse rounded-2xl bg-surface md:h-28 md:w-28" />
                  <div className="h-3 w-16 animate-pulse rounded bg-surface" />
                </div>
              ))}

            <AnimatePresence mode="popLayout" initial>
              {profilesReady &&
                profiles.map((p, idx) => {
                  const isSelecting = selectingProfileId === p.id;
                  const hasOtherSelection = selectingProfileId !== null && !isSelecting;
                  const isDeleting = deletingProfileId === p.id;
                  const cardMotion = getProfileCardMotion({
                    index: idx,
                    isSelecting,
                    hasOtherSelection,
                    reducedMotion: reduceMotion,
                  });

                  return (
                    <motion.div
                      key={p.id}
                      layout={!reduceMotion}
                      initial={cardMotion.initial}
                      animate={cardMotion.animate}
                      exit={cardMotion.exit}
                      transition={cardMotion.transition}
                      data-testid={`profile-card-motion-${p.id}`}
                      className="group relative flex flex-col items-center gap-3 will-change-transform"
                    >
                      <motion.button
                        ref={(el) => {
                          cardButtonRefs.current[idx] = el;
                        }}
                        type="button"
                        data-tv-focusable="true"
                        onClick={() => handleSelect(p)}
                        onKeyDown={(e) => handleCardKeyDown(idx, e)}
                        disabled={isBusy}
                        aria-busy={isSelecting}
                        aria-label={`Select profile ${p.name}${p.kidMode ? " (Kids Mode)" : ""}`}
                        whileHover={isBusy ? undefined : cardMotion.whileHover}
                        whileTap={isBusy ? undefined : cardMotion.whileTap}
                        className={`relative rounded-2xl overflow-hidden border-2 shadow-lg transition-[border-color,box-shadow] duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          isSelecting
                            ? "border-primary ring-4 ring-primary/25 shadow-xl shadow-primary/20 cursor-wait"
                            : "border-transparent group-hover:border-primary group-hover:shadow-xl group-hover:shadow-primary/15 cursor-pointer"
                        } disabled:cursor-not-allowed`}
                      >
                        <ProfileAvatarDisplay
                          avatar={p.avatar}
                          avatarColor={p.avatarColor}
                          name={p.name}
                          size="lg"
                        />
                        <AnimatePresence>
                          {isSelecting && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.92 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              transition={
                                reduceMotion ? PROFILE_REDUCED_TRANSITION : PROFILE_MODAL_SPRING
                              }
                              className="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-[2px]"
                            >
                              <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            </motion.div>
                          )}
                        </AnimatePresence>
                        {p.kidMode && (
                          <div className="absolute bottom-1 right-1 bg-yellow-500 text-black p-0.5 rounded font-mono text-[9px] uppercase font-bold flex items-center gap-0.5">
                            <Shield className="h-2 w-2" />
                            <span>Kid</span>
                          </div>
                        )}
                      </motion.button>

                      <span
                        className={`font-medium text-sm transition-colors duration-200 truncate max-w-full px-1 ${
                          isSelecting
                            ? "text-on-surface font-semibold"
                            : "text-on-surface-variant group-hover:text-on-surface"
                        }`}
                      >
                        {p.name}
                      </span>

                      <div className="flex gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity duration-200">
                        <button
                          type="button"
                          onClick={() => handleEditOpen(p)}
                          disabled={isBusy}
                          aria-label={`Edit profile ${p.name}`}
                          className="p-1.5 rounded bg-surface hover:bg-surface-hover text-on-surface-variant hover:text-primary transition-colors border border-border-custom disabled:opacity-50"
                          title="Edit Profile"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        {profiles.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteProfile({ id: p.id, name: p.name })}
                            disabled={isBusy}
                            aria-label={`Delete profile ${p.name}`}
                            className="p-1.5 rounded bg-surface hover:bg-surface-hover text-on-surface-variant hover:text-red-500 transition-colors border border-border-custom disabled:opacity-50"
                            title="Delete Profile"
                          >
                            {isDeleting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}

              {profilesReady && canAddProfile(profiles.length) && (() => {
                const addCardMotion = getProfileCardMotion({
                  index: profiles.length,
                  isSelecting: false,
                  hasOtherSelection: selectingProfileId !== null,
                  reducedMotion: reduceMotion,
                });
                return (
                  <motion.div
                    key="add-profile-card"
                    layout={!reduceMotion}
                    initial={addCardMotion.initial}
                    animate={addCardMotion.animate}
                    exit={addCardMotion.exit}
                    transition={addCardMotion.transition}
                    className="flex flex-col items-center gap-3 will-change-transform"
                  >
                    <motion.button
                      ref={(el) => {
                        cardButtonRefs.current[profiles.length] = el;
                      }}
                      type="button"
                      data-tv-focusable="true"
                      onClick={openCreateModal}
                      onKeyDown={(e) => handleCardKeyDown(profiles.length, e)}
                      disabled={isBusy}
                      aria-label="Add Profile"
                      whileHover={isBusy ? undefined : addCardMotion.whileHover}
                      whileTap={isBusy ? undefined : addCardMotion.whileTap}
                      className="flex h-24 w-24 md:h-28 md:w-28 items-center justify-center rounded-2xl border-2 border-dashed border-border-custom hover:border-primary bg-surface/30 hover:bg-surface/50 text-on-surface-variant hover:text-primary transition-colors duration-200 shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus className="h-8 w-8" />
                    </motion.button>
                    <span className="font-medium text-sm text-on-surface-variant">Add Profile</span>
                  </motion.div>
                );
              })()}
            </AnimatePresence>
          </motion.div>

          {profilesReady && !canAddProfile(profiles.length) && (
            <p className="mt-8 text-center text-xs text-on-surface-variant">
              You have reached the maximum of {MAX_PROFILES} profiles.
            </p>
          )}
        </div>

        <ConfirmDialog
          open={Boolean(confirmDeleteProfile)}
          title={`Delete "${confirmDeleteProfile?.name ?? "Profile"}"?`}
          description="All watchlist items, continue watching progress, episode tracking, and watch history for this profile will be permanently removed."
          confirmLabel="Delete Profile"
          cancelLabel="Keep Profile"
          destructive
          loading={Boolean(deletingProfileId)}
          onConfirm={handleConfirmDelete}
          onCancel={() => setConfirmDeleteProfile(null)}
        />

        <AnimatePresence>
          {showModal && (
            <motion.div
              key="profile-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
              onClick={closeModal}
              role="presentation"
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="profile-modal-title"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.93, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 8 }}
                transition={reduceMotion ? PROFILE_REDUCED_TRANSITION : PROFILE_MODAL_SPRING}
                className="liquid-glass-elevated relative max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-[var(--radius-sheet)] p-5 sm:max-w-xl sm:p-7 md:p-8 will-change-transform"
                onClick={(e) => e.stopPropagation()}
              >
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="absolute right-3 top-3 rounded-full border border-border-custom p-1.5 text-on-surface-variant transition-colors hover:bg-surface-hover hover:text-on-surface sm:right-4 sm:top-4"
              >
                <X className="h-4 w-4" />
              </button>

              <h2
                id="profile-modal-title"
                className="mb-4 flex items-center gap-2 pr-10 text-lg font-display font-semibold sm:mb-6 sm:text-xl"
              >
                <Sparkles className="h-5 w-5 shrink-0 text-primary" />
                <span>{isCreating ? "New Streaming Portal" : "Configure Portal"}</span>
              </h2>

              {formError && (
                <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-xs font-medium text-red-500 animate-fade-in">
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={isCreating ? handleCreate : handleEditSave} className="space-y-5 sm:space-y-6">
                <AvatarPicker
                  selectedAvatarId={selectedAvatarId}
                  selectedColor={selectedColor}
                  profileName={newName || "Viewer"}
                  onAvatarChange={setSelectedAvatarId}
                  onColorChange={setSelectedColor}
                />

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-on-surface-variant mb-1.5">
                    Profile Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={15}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Action Hero"
                    className="w-full rounded-xl border border-border-custom bg-background/50 py-2.5 px-4 text-xs sm:text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all duration-300"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-border-custom bg-background/40 p-3 sm:p-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-on-surface sm:text-sm">Kids Experience</p>
                    <p className="text-[10px] text-on-surface-variant sm:text-xs">
                      Filter out R/TV-MA mature titles and restricted genres
                    </p>
                  </div>
                  <label className="relative inline-flex shrink-0 cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={kidMode}
                      onChange={(e) => setKidMode(e.target.checked)}
                      className="peer sr-only"
                    />
                    <div className="h-5 w-9 rounded-full bg-border-custom after:absolute after:left-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-primary peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none" />
                  </label>
                </div>

                <div className="sticky bottom-0 z-10 -mx-4 sm:-mx-6 md:-mx-8 -mb-4 sm:-mb-6 md:-mb-8 flex flex-col-reverse gap-3 border-t border-border-custom bg-surface/95 px-4 py-3.5 backdrop-blur-md sm:flex-row sm:gap-4 sm:px-6 md:px-8">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={isSubmitting}
                    className="flex-1 min-h-[44px] rounded-xl border border-border-custom py-2.5 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-hover disabled:opacity-50 sm:text-sm"
                  >
                    Cancel
                  </button>
                  <LoadingButton
                    type="submit"
                    loading={isSubmitting}
                    loadingText={isCreating ? "Launching portal..." : "Saving settings..."}
                    disabled={isCreating && !canAddProfile(profiles.length)}
                    className="flex-1 min-h-[44px] rounded-xl bg-primary py-2.5 text-xs font-semibold text-primary-contrast transition-colors hover:brightness-110 sm:text-sm"
                  >
                    {isCreating ? "Launch Portal" : "Save Settings"}
                  </LoadingButton>
                </div>
              </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {toast && (
          <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />
        )}
      </div>
    </BrandShell>
  );
}
