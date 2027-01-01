import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import RankingHeroSprite from "../components/RankingHeroSprite.vue";

describe("RankingHeroSprite", () => {
  it.each([
    ["BOW", "shortbow", true],
    ["BOW", "longbow", true],
    ["BOW", "recurve-bow", true],
    ["SPEAR", "hunting-spear", false],
    ["SPEAR", "sentinel-pike", false],
    ["HALBERD", "halberd", false],
  ] as const)(
    "draws the complete %s/%s portrait in both poses",
    (type, visualKey, quiver) => {
      for (const pose of ["guard", "podium"] as const) {
        const wrapper = mount(RankingHeroSprite, {
          props: {
            classCode: "warrior",
            pose,
            visual: {
              appearance: { gender: "male", skinTone: 10, hairStyle: "bald" },
              equipment: [
                {
                  type,
                  visualKey,
                  name: "Translated weapon",
                  rarity: "Legendary",
                },
              ],
            },
          },
        });
        expect(wrapper.find('[data-slot="body"]').exists()).toBe(true);
        expect(wrapper.find('[data-slot="outfit"]').exists()).toBe(true);
        expect(wrapper.find('[data-slot="weapon"]').exists()).toBe(true);
        expect(wrapper.find('[data-slot="shield"]').exists()).toBe(quiver);
      }
    },
  );
});
