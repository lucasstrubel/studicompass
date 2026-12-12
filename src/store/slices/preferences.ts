import { parseProfileName } from "@/lib/profile";
import type { DemoState, SliceApi } from "../state";
import { validJobHours } from "../validation";

type PreferencesSlice = Pick<
  DemoState,
  | "setNotificationType"
  | "markRead"
  | "markNotificationRead"
  | "markAllNotificationsRead"
  | "setPlannerHideCompleted"
  | "setHintTone"
  | "saveProfile"
  | "completeOnboarding"
>;

/** Settings, profile, onboarding and what has been read. */
export function createPreferencesSlice({
  set,
  get,
}: SliceApi): PreferencesSlice {
  return {
    setNotificationType: (type, enabled) =>
      set((state) => ({
        notificationTypes: {
          ...state.notificationTypes,
          [type]: enabled,
        },
      })),
    markRead: (id) =>
      set((state) => ({
        readInboxIds: [...new Set([...state.readInboxIds, id])],
      })),
    markNotificationRead: (id) =>
      set((state) => ({
        readNotificationIds: [...new Set([...state.readNotificationIds, id])],
      })),
    markAllNotificationsRead: () =>
      set({
        readNotificationIds:
          get().resources.website.data?.notifications.map((item) => item.id) ??
          [],
      }),
    setPlannerHideCompleted: (plannerHideCompleted) =>
      set({ plannerHideCompleted }),
    setHintTone: (hintTone) => set({ hintTone }),
    saveProfile(profile) {
      const name = parseProfileName(profile);
      if (
        !name ||
        !validJobHours(profile.jobHoursPerWeek) ||
        typeof profile.goalRegularTime !== "boolean"
      )
        return false;
      set({
        profileName: name,
        goalRegularTime: profile.goalRegularTime,
        jobHoursPerWeek: profile.jobHoursPerWeek,
      });
      return true;
    },
    completeOnboarding(preferences) {
      if (preferences && !validJobHours(preferences.jobHoursPerWeek)) return;
      if (
        preferences?.profileName !== undefined &&
        preferences.profileName !== null &&
        !parseProfileName(preferences.profileName)
      )
        return;
      set({
        ...preferences,
        ...(preferences?.profileName !== undefined
          ? { profileName: parseProfileName(preferences.profileName) }
          : {}),
        onboardingComplete: true,
      });
    },
  };
}
