import { waLink } from "./format";
import type { Settings } from "./settings-defaults";
/** href is empty until the link is added in Admin > Website. */
export const socialLinks = (s: Settings) => [
  { name: "Instagram", href: s.social.instagram },
  { name: "Facebook", href: s.social.facebook },
  { name: "WhatsApp", href: s.social.whatsapp ? waLink(s.social.whatsapp) : "" },
];
