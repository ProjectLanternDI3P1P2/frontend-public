import type {
  ExplorerDefinition,
  ExplorerItem,
  HeroExplorerResponse,
  StatisticScope,
  StatisticUnit,
} from "./types";

export const scopeLabels: Record<StatisticScope, string> = {
  hero: "Hero",
  account: "Account",
  wallet: "Wallet",
};

const units = new Set(["number", "ratio", "seconds", "date", "text", "gold"]);
const statuses = new Set(["available", "partial", "unavailable"]);
const integer = new Intl.NumberFormat("en-GB");
const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
const instant = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "medium",
  timeZone: "UTC",
});

function formatDate(raw: string): string | null {
  // PostgreSQL may send a space instead of T and a two-digit UTC offset.
  const dayOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw);
  if (!dayOnly && !/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(raw)) return null;
  const iso = raw.replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00");
  const zoned = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : iso + "Z";
  const parsed = Date.parse(dayOnly ? raw : zoned);
  if (!Number.isFinite(parsed)) return null;
  return dayOnly ? date.format(parsed) : `${instant.format(parsed)} UTC`;
}

/** Keep integer and fractional digits exact, including numbers beyond 2^53. */
export function formatMeasurement(raw: string, unit: StatisticUnit): string | null {
  const value = raw.trim();
  if (unit === "text") return value || null;
  if (unit === "date") return formatDate(value);
  if (!/^-?\d+(?:\.\d+)?$/.test(value)) return null;
  const negative = value.startsWith("-");
  const [whole = "0", fraction = ""] = value.replace("-", "").split(".");
  const offset = unit === "ratio" ? 2 : 0;
  const digits = whole + fraction.padEnd(offset, "0").slice(0, offset);
  let end = fraction.length;
  while (end > offset && fraction[end - 1] === "0") end--;
  const decimal = fraction.slice(offset, end);
  const amount = BigInt(digits);
  const sign = negative && (amount > 0n || decimal) ? "−" : "";
  const rest = decimal ? "." + decimal : "";
  if (unit === "seconds") {
    const hours = amount / 3600n;
    const minutes = (amount / 60n) % 60n;
    const parts = [
      hours && `${integer.format(hours)}h`,
      minutes && `${minutes}m`,
      `${amount % 60n}${rest}s`,
    ];
    return sign + parts.filter(Boolean).join(" ");
  }
  const suffix = unit === "ratio" ? "%" : unit === "gold" ? " gold" : "";
  return sign + integer.format(amount) + rest + suffix;
}

function validDefinition(item: ExplorerDefinition): boolean {
  return (
    Number.isSafeInteger(item.number) && item.number > 0 &&
    Number.isSafeInteger(item.category) && item.category >= 1 && item.category <= 17 &&
    typeof item.label === "string" && !!item.label.trim() &&
    typeof item.family === "string" && !!item.family.trim() &&
    Object.hasOwn(scopeLabels, item.scope) && units.has(item.unit)
  );
}

function validMeasurement(item: ExplorerItem, category: number): boolean {
  if (!Array.isArray(item.values)) return false;
  if (item.category !== category)
    return item.status === "notRequested" && item.values.length === 0;
  return statuses.has(item.status) && item.values.every(({ value, label }) =>
    typeof value === "string" && (label === null || typeof label === "string"),
  );
}

/** Keep navigation independent of the selected category's private measurements. */
export function readExplorer(response: HeroExplorerResponse, heroId: string, category: number) {
  if (response.heroId !== heroId || response.category !== category)
    throw new Error("Unexpected statistics response");
  const catalogue: ExplorerDefinition[] = [];
  const selected: ExplorerItem[] = [];
  const numbers = new Set<number>();
  for (const item of response.items) {
    if (!validDefinition(item) || !validMeasurement(item, category) || numbers.has(item.number))
      throw new Error("Invalid statistics catalogue");
    const { number, family, label, scope, unit } = item;
    numbers.add(number);
    const definition = { number, category: item.category, family, label, scope, unit };
    catalogue.push(definition);
    if (item.category === category) {
      selected.push({
        ...definition,
        status: item.status,
        values: item.values.map(({ label, value }) => ({ label, value })),
      });
    }
  }
  if (catalogue.length && !selected.length) throw new Error("Missing statistics category");
  return { catalogue, selected, asOf: response.asOf };
}

export function familiesOf(catalogue: ExplorerDefinition[]) {
  const families = new Map<number, { name: string; category: number; count: number }>();
  for (const { category, family } of catalogue) {
    const existing = families.get(category);
    if (existing) existing.count++;
    else families.set(category, { name: family, category, count: 1 });
  }
  return [...families.values()].sort((a, b) => a.category - b.category);
}

/** Multi-word queries match across the visible labels, regardless of word order. */
export function matchesSearch(query: string, ...labels: string[]): boolean {
  const text = labels.join(" ").toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).every((part) => text.includes(part));
}
