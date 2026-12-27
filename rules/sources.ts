/** Every rule on the page points at one of these. `read` is the day a person last read the document. */
export const SOURCES = {
  directions: { name: "CERT-In Directions, 28 April 2022", url: "https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf", read: "2026-12-27" },
  faq: { name: "CERT-In FAQ, May 2022", url: "https://www.cert-in.org.in/PDF/FAQs_on_CyberSecurityDirections_May2022.pdf", read: "2026-12-27" },
  form: { name: "CERT-In incident reporting form", url: "https://www.cert-in.org.in/PDF/certinirform.pdf", read: "2026-12-27" },
  small: { name: "CERT-In extension for small firms, 27 June 2022", url: "https://www.cert-in.org.in/PDF/CERT-In_directions_extension_MSMEs_and_validation_27.06.2022.pdf", read: "2026-12-27" },
  rbi: { name: "RBI Directions for commercial banks, 31 July 2026", url: "https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13643&Mode=0", read: "2026-12-27" },
  sebi: { name: "SEBI circular, August 2024", url: "https://www.sebi.gov.in/sebi_data/attachdocs/aug-2024/1724326790365.pdf", read: "2026-12-27" },
  dpdp: { name: "Data protection rules, November 2025", url: "https://egazette.gov.in/WriteReadData/2025/267650.pdf", read: "2026-12-27" },
} as const;

export type SourceId = keyof typeof SOURCES;
/** `where` is the place in the document. No source means it is our own advice, and the page says so. */
export interface Reason { text: string; source?: SourceId; where?: string }

export const MAIL = "incident@cert-in.org.in";
export const PHONE = "1800-11-4949";
