/**
 * The four channels (Kanal): origin systems whose content StudiCompass bundles. This list is the only place
 * that names them; the type `Channel`, the services behind the store and the settings derive from it.
 */
export const CHANNELS = ["pos", "moodle", "mail", "website"] as const;

export type Channel = (typeof CHANNELS)[number];

/** Names of the channels; the calendar export uses them as well as the interface, so they live with the list. */
export const CHANNEL_LABELS: Record<Channel, string> = {
  pos: "POS",
  moodle: "Moodle",
  mail: "Mail",
  website: "Website",
};

export function isChannel(key: string): key is Channel {
  return (CHANNELS as readonly string[]).includes(key);
}
