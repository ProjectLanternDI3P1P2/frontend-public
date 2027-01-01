import type { HeroAppearance, HeroHairStyle } from "./hero-look/heroLook";
import type { RankingHeroVisual } from "./types";

/** Keep cosmetic fields only when rendering a public payload. */
export function publicHeroVisual(
  visual?: RankingHeroVisual | null,
): RankingHeroVisual | null {
  if (!visual?.appearance) return null;
  const { gender, skinTone, hairStyle, hairColor } = visual.appearance;
  const appearance: Partial<HeroAppearance> = {
    skinTone,
    hairColor,
    ...(gender === "male" || gender === "female" ? { gender } : {}),
    ...(["bald", "bob1", "dap1"].includes(hairStyle ?? "")
      ? { hairStyle: hairStyle as HeroHairStyle }
      : {}),
  };

  return {
    appearance,
    equipment: Array.isArray(visual.equipment)
      ? visual.equipment.flatMap((item) =>
          typeof item?.type === "string" &&
          typeof item.name === "string" &&
          typeof item.rarity === "string"
            ? [
                {
                  type: item.type,
                  name: item.name,
                  rarity: item.rarity,
                  ...(typeof item.visualKey === "string"
                    ? { visualKey: item.visualKey }
                    : {}),
                },
              ]
            : [],
        )
      : null,
  };
}
