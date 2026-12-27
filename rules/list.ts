/** Annexure I of the Directions. `official` must match rules/official/annexure-1.txt, and a test checks it. */
export const TYPES = [
  { id: "i", plain: "Targeted scanning of critical systems", official: "Targeted scanning/probing of critical networks/systems" },
  { id: "ii", plain: "Critical system or information taken over", official: "Compromise of critical systems/information" },
  { id: "iii", plain: "Someone got into a system or data without permission", official: "Unauthorised access of IT systems/data" },
  { id: "iv", plain: "Website changed or broken into", official: "Defacement of website or intrusion into a website and unauthorised changes such as inserting malicious code, links to external websites etc." },
  { id: "v", plain: "Ransomware, virus or other harmful software", official: "Malicious code attacks such as spreading of virus/worm/Trojan/Bots/Spyware/Ransomware/Cryptominers" },
  { id: "vi", plain: "Attack on a database, mail or DNS server, or a router", official: "Attack on servers such as Database, Mail and DNS and network devices such as Routers" },
  { id: "vii", plain: "Phishing, spoofing or identity theft", official: "Identity Theft, spoofing and phishing attacks" },
  { id: "viii", plain: "Service flooded or knocked offline (DoS, DDoS)", official: "Denial of Service (DoS) and Distributed Denial of Service (DDoS) attacks" },
  { id: "ix", plain: "Attack on critical infrastructure, plant controls or Wi-Fi", official: "Attacks on Critical infrastructure, SCADA and operational technology systems and Wireless networks" },
  { id: "x", plain: "Attack on an application, such as a web shop", official: "Attacks on Application such as E-Governance, E-Commerce etc." },
  { id: "xi", plain: "Data breach: information was taken", official: "Data Breach" },
  { id: "xii", plain: "Data leak: information was exposed, even by accident", official: "Data Leak" },
  { id: "xiii", plain: "Attack on connected devices, such as cameras", official: "Attacks on Internet of Things (IoT) devices and associated systems, networks, software, servers" },
  { id: "xiv", plain: "Digital payment system affected", official: "Attacks or incident affecting Digital Payment systems" },
  { id: "xv", plain: "Attack through a harmful mobile app", official: "Attacks through Malicious mobile Apps" },
  { id: "xvi", plain: "Fake mobile app", official: "Fake mobile Apps" },
  { id: "xvii", plain: "Social media account taken over", official: "Unauthorised access to social media accounts" },
  { id: "xviii", plain: "Cloud systems attacked, or acting suspiciously", official: "Attacks or malicious/suspicious activities affecting Cloud computing systems/servers/software/applications" },
  { id: "xix", plain: "Big data, blockchain, virtual assets, robots, 3D printing or drones", official: "Attacks or malicious/suspicious activities affecting systems/servers/networks/software/applications related to Big Data, Block chain, virtual assets, virtual asset exchanges, custodian wallets, Robotics, 3D and 4D Printing, additive manufacturing, Drones" },
  { id: "xx", plain: "AI or machine learning system attacked", official: "Attacks or malicious/suspicious activities affecting systems/servers/software/applications related to Artificial Intelligence and Machine Learning" },
] as const;

export type TypeId = (typeof TYPES)[number]["id"];
export type Kind = TypeId | "none" | "unsure";
export const KINDS: readonly Kind[] = [...TYPES.map((t) => t.id), "none", "unsure"];
export const typeOf = (kind: string) => TYPES.find((t) => t.id === kind);

/** The four points of FAQ 30, as questions. */
export const POINTS = [
  { id: "data", ask: "Was information taken or exposed?", help: "Data of any kind. An accident counts." },
  { id: "scale", ask: "Did someone get into a computer or website, or is it large in scale?", help: "The FAQ says “large-scale or most frequent incidents” and gives getting into computers and websites as examples." },
  { id: "public", ask: "Is it severe, and on systems the public depends on?", help: "The FAQ says “public information infrastructure”, such as an internet backbone. It does not define the term further." },
  { id: "safety", ask: "Could people be harmed?", help: "" },
] as const;
export type PointId = (typeof POINTS)[number]["id"];
export type Yes = "yes" | "no" | "unsure";
export type Points = Record<PointId, Yes>;
