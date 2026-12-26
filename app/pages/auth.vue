<script setup lang="ts">
import { useAuth } from "~/features/auth/composables/useAuth";
import { NoticeTone } from "~/shared/ui/ui.types";

definePageMeta({ fullBleed: true });
useSeoMeta({ title: "Sign in", robots: "noindex" });

const { ready, canSignIn, login, register } = useAuth();
const pending = ref<"login" | "register" | null>(null);
const error = ref("");
const deleted = useState("lantern.account.deleted", () => false);

onBeforeUnmount(() => {
  deleted.value = false;
});

async function start(action: "login" | "register") {
  pending.value = action;
  error.value = "";
  try {
    await (action === "login" ? login() : register());
  } catch {
    error.value = "Could not reach sign-in. Please try again.";
  } finally {
    pending.value = null;
  }
}
</script>

<template>
  <UiAuthScreen
    :disabled="!canSignIn"
    :pending="pending"
    @login="start('login')"
    @register="start('register')"
  >
    <template #status>
      <UiNotice v-if="error" :tone="NoticeTone.DANGER">{{ error }}</UiNotice>
      <UiNotice v-else-if="deleted" :tone="NoticeTone.SUCCESS">
        Your account has been deleted and you have been signed out.
      </UiNotice>
      <UiNotice v-else-if="ready && !canSignIn">Sign-in is unavailable.</UiNotice>
    </template>
  </UiAuthScreen>
</template>
