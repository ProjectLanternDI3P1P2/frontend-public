/** A schema.org script for `useHead`. `<` is escaped because player names end up in it. */
export function jsonLdScript(data: Record<string, unknown>) {
  return {
    type: "application/ld+json" as const,
    innerHTML: JSON.stringify({
      "@context": "https://schema.org",
      ...data,
    }).replaceAll("<", String.raw`\u003c`),
  };
}
