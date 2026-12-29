<script setup lang="ts">
/**
 * The three playable classes, standing in the hall. Names, descriptions, health and first
 * abilities are those the Player service seeds: change them there first.
 */
import mageUrl from "~/assets/dungeon/hero-mage.webp";
import shamanUrl from "~/assets/dungeon/hero-shaman.webp";
import warriorUrl from "~/assets/dungeon/hero-warrior.webp";

const CLASSES = [
  {
    name: "Warrior",
    sheet: warriorUrl,
    description: "Front-line fighter. Takes the hits and protects the team.",
    health: 60,
    ability: "Strike",
  },
  {
    name: "Shaman",
    sheet: shamanUrl,
    description:
      "Spirit wielder. Uses totems and resilience to support the party.",
    health: 50,
    ability: "Totem",
  },
  {
    name: "Mage",
    sheet: mageUrl,
    description: "Master of the arcane. Ranged area damage, but fragile.",
    health: 45,
    ability: "Arcane Bolt",
  },
];
</script>

<template>
  <section class="hero-classes" aria-labelledby="hero-classes-title">
    <div class="layout-container hero-classes__intro">
      <h2 id="hero-classes-title">Choose your hero: warrior, shaman or mage</h2>
      <p>
        Pick a class, then a name, a skin tone and a haircut. You can keep up to
        ten heroes.
      </p>
    </div>

    <div class="hero-classes__hall">
      <div class="layout-container">
        <ul class="hero-classes__list">
          <li
            v-for="heroClass in CLASSES"
            :key="heroClass.name"
            class="hero-classes__hero"
          >
            <span
              class="hero-classes__sprite"
              :style="{ backgroundImage: `url(${heroClass.sheet})` }"
              aria-hidden="true"
            />
            <div class="hero-classes__copy">
              <h3>{{ heroClass.name }}</h3>
              <p>{{ heroClass.description }}</p>
              <dl>
                <div>
                  <dt>Base health</dt>
                  <dd>{{ heroClass.health }}</dd>
                </div>
                <div>
                  <dt>First ability</dt>
                  <dd>{{ heroClass.ability }}</dd>
                </div>
              </dl>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.hero-classes {
  --u: 4px; // One pixel of the art.

  @include bp.from("lg") {
    --u: 6px;
  }

  padding-block-start: var(--space-9);

  &__intro {
    display: grid;
    gap: var(--space-3);
    margin-block-end: var(--space-7);

    h2 {
      font-size: var(--font-size-2xl);
    }

    p {
      max-inline-size: 52ch;
      color: var(--color-text-muted);
    }
  }

  // Bricks behind the heroes, the floor under their feet, then the dark where one reads.
  &__hall {
    @include bp.from("md") {
      background:
        linear-gradient(rgb(16 13 20 / 45%), rgb(16 13 20 / 45%)) 0 0 / 100%
          calc(56 * var(--u)) no-repeat,
        url("~/assets/dungeon/floor.png") 50% calc(40 * var(--u)) /
          calc(64 * var(--u)) calc(16 * var(--u)) repeat-x,
        url("~/assets/dungeon/wall.png") 50% calc(-24 * var(--u)) /
          calc(96 * var(--u)) calc(64 * var(--u)) repeat-x;
      image-rendering: pixelated;
    }
  }

  &__list {
    // Not `none`: Safari would stop announcing the list.
    list-style-type: "";
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-6);

    @include bp.from("md") {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  &__hero {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: var(--space-4);

    @include bp.from("md") {
      grid-template-columns: 1fr;
      justify-items: center;
      gap: var(--space-6);
    }
  }

  // Four frames of "on guard", facing the visitor.
  &__sprite {
    inline-size: calc(48 * var(--u));
    block-size: calc(48 * var(--u));
    margin-block: calc(-4 * var(--u)) calc(-4 * var(--u));
    background-position: 0 0;
    background-size: calc(384 * var(--u)) calc(192 * var(--u));
    image-rendering: pixelated;

    @media (max-width: 767px) {
      --u: 3px;
    }

    @include bp.from("md") {
      margin-block: calc(6 * var(--u)) calc(2 * var(--u));
    }

    @include bp.motion-safe {
      animation: hero-classes-guard 0.9s steps(4) infinite;
    }
  }

  &__copy {
    display: grid;
    gap: var(--space-2);

    @include bp.from("md") {
      max-inline-size: 20rem;
    }

    h3 {
      font-size: var(--font-size-xl);
    }

    p {
      color: var(--color-text-muted);
    }
  }

  dl {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-5);
    margin-block-start: var(--space-2);
  }

  dt {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }

  dd {
    font-family: var(--font-family-display);
    font-size: var(--font-size-lg);
    color: var(--color-text-highlight);
  }
}

@keyframes hero-classes-guard {
  to {
    background-position-x: calc(-192 * var(--u));
  }
}
</style>
