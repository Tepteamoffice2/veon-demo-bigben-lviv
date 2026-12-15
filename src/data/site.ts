// Facts only from veon/client.json (company.contacts, business_lines, products_services).
export const EMAIL = "kurtgal02@gmail.com";

export interface Phone { href: string; label: string; }
export const PHONES: Phone[] = [
  { href: "tel:+380965852615", label: "096 585 26 15" },
  { href: "tel:+380673747105", label: "067 374 71 05" },
];
export const MAIN_PHONE = PHONES[0]!;

export const ADDRESS = "вул. Максимовича, 2";
export const CITY = "Львів";
export const MAP_URL =
  "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("вул. Максимовича, 2, Львів");

export const mailto = (subject: string): string =>
  `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`;

export const FUTURE_NOTE = "Розділ у розробці";

export interface NavItem { href: string; label: string; }
export const NAV: NavItem[] = [
  { href: "#languages", label: "Мови" },
  { href: "#poland", label: "Польща" },
  { href: "#format", label: "Навчання" },
  { href: "#services", label: "Іспити й переклади" },
  { href: "#kids", label: "Дітям" },
  { href: "#contacts", label: "Контакти" },
];

export interface Language {
  code: string;
  /** self-name, split so that special letters can be accented */
  parts: { text: string; mark?: boolean }[];
  self: string;
  uk: string;
  /** genitive for «Курс … мови» */
  gen: string;
  accent?: boolean;
}
export const LANGUAGES: Language[] = [
  { code: "en", self: "English", parts: [{ text: "English" }], uk: "Англійська", gen: "англійської" },
  { code: "pl", self: "Polski", parts: [{ text: "Polski" }], uk: "Польська", gen: "польської", accent: true },
  { code: "de", self: "Deutsch", parts: [{ text: "Deutsch" }], uk: "Німецька", gen: "німецької" },
  { code: "it", self: "Italiano", parts: [{ text: "Italiano" }], uk: "Італійська", gen: "італійської" },
  { code: "cs", self: "Čeština", parts: [{ text: "Č", mark: true }, { text: "eština" }], uk: "Чеська", gen: "чеської" },
  { code: "fr", self: "Français", parts: [{ text: "Fran" }, { text: "ç", mark: true }, { text: "ais" }], uk: "Французька", gen: "французької" },
];
