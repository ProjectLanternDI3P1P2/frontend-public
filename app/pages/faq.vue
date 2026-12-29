<script setup lang="ts">
const QUESTIONS = [
  {
    question: "What is Project Lantern?",
    answer:
      "Project Lantern is a turn-based dungeon crawler, a role-playing game where you explore a dungeon room by room, fight monsters, collect equipment and beat a boss on each of the four floors.",
  },
  {
    question: "Do I need to download the game?",
    answer:
      "No. Project Lantern is a browser game: open the page, sign in and play.",
  },
  {
    question: "Do I need an account to play?",
    answer:
      "Yes, an account keeps your heroes, their levels and their equipment. The leaderboard and the public player profiles are open to everyone.",
  },
  {
    question: "Can I play with friends?",
    answer:
      "Yes. Create a lobby and share its invite code to play in online co-op with up to four players. You can also send the code of a dungeon to a friend who wants to replay it.",
  },
  {
    question: "Can I play on a phone?",
    answer:
      "Yes. An on-screen pad replaces the keyboard to walk through the dungeon.",
  },
  {
    question: "How many heroes can I create?",
    answer:
      "Up to ten per account, each with a class (warrior, shaman or mage), a name and an appearance.",
  },
  {
    question: "What happens when I lose a fight?",
    answer:
      "The run is over. Your hero stays on your account and can enter a new dungeon.",
  },
];

usePageSeo(
  "FAQ: browser game, co-op, heroes and accounts",
  "Answers about Project Lantern, the turn-based dungeon crawler in your browser: accounts, online co-op, mobile play, heroes and dungeon codes.",
);
useHead({
  script: [
    jsonLdScript({
      "@type": "FAQPage",
      mainEntity: QUESTIONS.map(({ question, answer }) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    }),
  ],
});
</script>

<template>
  <div class="faq">
    <h1>Frequently asked questions</h1>
    <section v-for="item in QUESTIONS" :key="item.question">
      <h2>{{ item.question }}</h2>
      <p>{{ item.answer }}</p>
    </section>
    <p>
      Ready to go down? Read <NuxtLink to="/how-to-play">how to play</NuxtLink>
      or <NuxtLink to="/heroes">choose a hero class</NuxtLink>.
    </p>
  </div>
</template>

<style scoped lang="scss">
.faq {
  display: grid;
  gap: var(--space-6);

  section {
    display: grid;
    gap: var(--space-2);
  }

  h2 {
    font-size: var(--font-size-xl);
  }

  p {
    max-inline-size: 65ch;
  }
}
</style>
