<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useAccountApi } from "~/features/account/api/accountApi";
import { useAuth } from "~/features/auth/composables/useAuth";
import { useLeaderboardApi } from "~/features/leaderboard/api/leaderboardApi";
import LeaderboardLoadState from "~/features/leaderboard/components/LeaderboardLoadState.vue";
import PlayerProfileView from "~/features/leaderboard/components/PlayerProfileView.vue";
import { GENERIC_LOAD_ERROR } from "~/features/leaderboard/composables/loadError";
import { parseProfileQuery, profileQueryParams } from "~/features/leaderboard/profileRules";
import type { PlayerProfile, ProfileQuery } from "~/features/leaderboard/types";
import { ButtonType, ButtonVariant, NoticeTone } from "~/shared/ui/ui.types";
import { GatewayError } from "~/shared/utils/gateway";

useSeoMeta({ title: "My profile", robots: "noindex" });

const { ready, user, clearSession } = useAuth();
const route = useRoute();
const api = useAccountApi();
const leaderboard = useLeaderboardApi({ authenticated: true });
const confirmed = ref(false);
const pending = ref(false);
const deleted = useState("lantern.account.deleted", () => false);
const error = ref("");
const viewerId = computed(() => (ready.value && !deleted.value ? user.value?.id : undefined));
const query = computed(() => parseProfileQuery(route.query));
const profile = ref<PlayerProfile | null>(null);
const profileLoading = ref(false);
const profileFailed = ref(false);
const attempt = ref(0);

onMounted(() => {
  watch(
    [viewerId, query, attempt],
    async ([viewer, filters], [previousViewer], onCleanup) => {
      if (viewer !== previousViewer) profile.value = null;
      profileFailed.value = false;
      profileLoading.value = !!viewer;
      if (!viewer) return;

      const request = new AbortController();
      onCleanup(() => request.abort());
      try {
        const result = await leaderboard.getOwnProfile(filters, request.signal);
        if (!request.signal.aborted) profile.value = result;
      } catch {
        if (!request.signal.aborted) {
          profile.value = null;
          profileFailed.value = true;
        }
      } finally {
        if (!request.signal.aborted) profileLoading.value = false;
      }
    },
    { immediate: true },
  );
});

function change(filters: ProfileQuery) {
  return navigateTo({ query: profileQueryParams(filters) }, { replace: true });
}

watch(
  () => user.value?.id,
  () => {
    confirmed.value = false;
  },
);

async function deleteAccount() {
  if (!user.value || !confirmed.value || pending.value) return;

  pending.value = true;
  error.value = "";
  try {
    await api.deleteAccount();
    deleted.value = true;
    clearSession();
  } catch (error_) {
    error.value =
      error_ instanceof GatewayError && error_.status === 409
        ? "End or abandon all open game sessions before deleting your account."
        : "We could not confirm deletion. You can safely retry.";
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <div class="account-page">
    <h1 v-if="!profile || !viewerId">My profile</h1>
    <UiNotice v-if="deleted" :tone="NoticeTone.SUCCESS">
      Your account has been deleted and you have been signed out.
    </UiNotice>
    <UiNotice v-else-if="!ready">Checking your session...</UiNotice>
    <UiNotice v-else-if="!user">Sign in to manage your account.</UiNotice>
    <template v-if="viewerId">
      <PlayerProfileView
        v-if="profile"
        :profile="profile"
        :query="query"
        :loading="profileLoading"
        @change="change"
      />
      <LeaderboardLoadState
        :loading="profileLoading"
        :failed="profileFailed"
        :error="GENERIC_LOAD_ERROR"
        :loading-label="profile ? 'Loading runs…' : 'Loading player profile…'"
        error-title="Could not load your profile"
        @retry="attempt++"
      />
    </template>
    <UiNotice v-if="error" :tone="NoticeTone.DANGER">{{ error }}</UiNotice>
    <form
      v-if="ready && user && !deleted"
      class="account-page__form"
      @submit.prevent="deleteAccount"
    >
      <h2>Delete my account</h2>
      <p>This action is permanent. Your past scores stay on the leaderboard without your name.</p>
      <UiCheckbox
        id="confirm-account-deletion"
        v-model="confirmed"
        label="I confirm that I want to permanently delete my account."
        :disabled="pending"
      />
      <UiButton
        :type="ButtonType.SUBMIT"
        :variant="ButtonVariant.DANGER"
        :disabled="!confirmed"
        :busy="pending"
      >
        Delete my account
      </UiButton>
    </form>
  </div>
</template>

<style scoped lang="scss">
.account-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}
.account-page__form {
  display: grid;
  justify-items: start;
  gap: var(--space-4);
}
</style>
