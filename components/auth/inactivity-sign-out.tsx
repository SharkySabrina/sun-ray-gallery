"use client";

import { useEffect, useMemo } from "react";
import { createClient as createSupabaseClient } from "@/lib/supabase/client";

const INACTIVITY_LIMIT_MS = 60 * 60 * 1000;
const ACTIVITY_STORAGE_PREFIX = "sun-ray-gallery:last-activity:";
const ACTIVITY_THROTTLE_MS = 5_000;
const DEPLOYMENT_STORAGE_KEY = "sun-ray-gallery:deployment-id";

type InactivitySignOutProps = {
  deploymentId: string;
};

export function InactivitySignOut({
  deploymentId,
}: InactivitySignOutProps) {
  const supabase = useMemo(() => createSupabaseClient(), []);

  useEffect(() => {
    let currentUserId: string | null = null;
    let timeoutId: number | undefined;
    let lastStorageWrite = 0;

    function getStorageKey() {
      return currentUserId
        ? `${ACTIVITY_STORAGE_PREFIX}${currentUserId}`
        : null;
    }

    function getLastActivity() {
      const key = getStorageKey();
      if (!key) return Date.now();

      const stored = Number(window.localStorage.getItem(key));
      return Number.isFinite(stored) && stored > 0 ? stored : Date.now();
    }

    async function checkInactivity() {
      if (!currentUserId) return;

      const elapsed = Date.now() - getLastActivity();

      if (elapsed >= INACTIVITY_LIMIT_MS) {
        const { error } = await supabase.auth.signOut({ scope: "local" });

        if (error) {
          console.error("Inactive-session sign-out failed:", error.message);
        }

        return;
      }

      scheduleTimeout();
    }

    function scheduleTimeout() {
      window.clearTimeout(timeoutId);

      if (!currentUserId) return;

      const remaining =
        INACTIVITY_LIMIT_MS - (Date.now() - getLastActivity());

      if (remaining <= 0) {
        void checkInactivity();
        return;
      }

      timeoutId = window.setTimeout(() => {
        void checkInactivity();
      }, remaining);
    }

    function recordActivity() {
      if (!currentUserId) return;

      if (Date.now() - getLastActivity() >= INACTIVITY_LIMIT_MS) {
        void checkInactivity();
        return;
      }

      const now = Date.now();

      if (now - lastStorageWrite >= ACTIVITY_THROTTLE_MS) {
        const key = getStorageKey();

        if (key) {
          window.localStorage.setItem(key, String(now));
          lastStorageWrite = now;
        }
      }

      scheduleTimeout();
    }

    function handleStorage(event: StorageEvent) {
      if (event.key === getStorageKey()) {
        scheduleTimeout();
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void checkInactivity();
      }
    }

    const activityEvents = [
      "pointerdown",
      "pointermove",
      "keydown",
      "scroll",
      "touchstart",
    ] as const;

    activityEvents.forEach((eventName) => {
      window.addEventListener(eventName, recordActivity, { passive: true });
    });

    window.addEventListener("storage", handleStorage);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      currentUserId = session?.user.id ?? null;

      if (!currentUserId) {
        window.clearTimeout(timeoutId);
        return;
      }

      const key = getStorageKey();

      if (event === "SIGNED_IN" && key) {
        const now = Date.now();
        window.localStorage.setItem(key, String(now));
        lastStorageWrite = now;
      } else if (key && !window.localStorage.getItem(key)) {
        window.localStorage.setItem(key, String(Date.now()));
      }

      scheduleTimeout();
    });

    async function checkDeployment() {
      try {
        const previousDeploymentId = window.localStorage.getItem(
          DEPLOYMENT_STORAGE_KEY,
        );

        if (!previousDeploymentId) {
          window.localStorage.setItem(DEPLOYMENT_STORAGE_KEY, deploymentId);
          return;
        }

        if (previousDeploymentId === deploymentId) return;

        // Wait for Supabase to restore the browser session before signing out.
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session) {
          const { error } = await supabase.auth.signOut({ scope: "local" });

          if (error) {
            console.error("Redeploy sign-out failed:", error.message);
            return;
          }
        }

        window.localStorage.setItem(DEPLOYMENT_STORAGE_KEY, deploymentId);
      } catch (error) {
        console.error("Could not check the deployment ID:", error);
      }
    }

    void checkDeployment();

    return () => {
      window.clearTimeout(timeoutId);
      subscription.unsubscribe();

      activityEvents.forEach((eventName) => {
        window.removeEventListener(eventName, recordActivity);
      });

      window.removeEventListener("storage", handleStorage);
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange,
      );
    };
  }, [deploymentId, supabase]);

  return null;
}