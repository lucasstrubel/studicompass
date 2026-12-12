import { CHANNEL_LABELS } from "@/domain/channels";
import type { TrafficLight } from "@/domain/types";
import type { ServiceKey } from "@/services/types";

export { CHANNEL_LABELS };

/** UI names of the traffic-light status. */
export const STATUS_LABELS: Record<TrafficLight, string> = {
  onTrack: "Im Plan",
  tight: "Knapp",
  critical: "Kritisch",
};

/** UI names of the services behind the store (four channels plus rules and assistant). */
export const SERVICE_LABELS: Record<ServiceKey, string> = {
  ...CHANNEL_LABELS,
  rules: "Regelwerk",
  assistant: "Assistent",
};
