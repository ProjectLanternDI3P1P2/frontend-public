<script setup lang="ts">
import torchImage from "~/assets/dungeon/objects.png";
import { useAuth } from "~/features/auth/composables/useAuth";

const config = useRuntimeConfig();
const route = useRoute();
const { ready, canSignIn, isAuthenticated, user, login, logout } = useAuth();
const authPending = ref(false);
const authError = ref("");

async function changeSession() {
  authPending.value = true;
  authError.value = "";
  try {
    if (isAuthenticated.value) {
      await logout();
    } else {
      await login();
    }
  } catch {
    authError.value = "Could not reach sign-in. Please try again.";
  } finally {
    authPending.value = false;
  }
}
</script>

<template>
  <UiSiteShell
    :full-bleed="Boolean(route.meta.fullBleed)"
    :version="config.public.appVersion"
    :commit="config.public.commitSha"
  >
    <template #navigation>
      <UiTopNavigation
        :torch-image="torchImage"
        :game-base="config.public.gameUrl"
        :signed-in="isAuthenticated"
        :username="user?.username"
        :can-sign-in="canSignIn"
        :auth-pending="authPending"
        @session="changeSession"
      >
        <template v-if="authError || (ready && !canSignIn)" #status>
          <output v-if="authError" aria-label="Session error">{{ authError }}</output>
          <output v-else aria-label="Sign-in availability"
            >Sign-in is unavailable.</output
          >
        </template>
      </UiTopNavigation>
    </template>
    <slot />
  </UiSiteShell>
</template>
