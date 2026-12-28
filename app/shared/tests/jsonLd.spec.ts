import { expect, it } from "vitest";
import { jsonLdScript } from "../utils/jsonLd";

it("cannot be closed by a player name and still parses to the same data", () => {
  const name = "</script><script>alert(1)</script>";
  const { innerHTML } = jsonLdScript({ "@type": "Thing", name });

  expect(innerHTML).not.toContain("<");
  expect(JSON.parse(innerHTML)).toEqual({
    "@context": "https://schema.org",
    "@type": "Thing",
    name,
  });
});
