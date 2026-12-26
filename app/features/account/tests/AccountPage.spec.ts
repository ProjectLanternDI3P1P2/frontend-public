import { flushPromises, mount } from "@vue/test-utils";
import { ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import type { AuthUser } from "~/features/auth/types";
import AccountPage from "~/pages/account/index.vue";
import UiButton from "~/shared/ui/UiButton.vue";
import UiCheckbox from "~/shared/ui/UiCheckbox.vue";
import UiNotice from "~/shared/ui/UiNotice.vue";
import { createGatewayClient } from "~/shared/utils/gateway";

const { useAuth, useGateway } = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useGateway: vi.fn(),
}));
vi.mock("~/features/auth/composables/useAuth", () => ({ useAuth }));
vi.mock("~/shared/composables/useGateway", () => ({ useGateway }));

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

function setup(status: number, profileAvailable = true) {
  const ready = ref(false);
  const user = ref<AuthUser | null>(null);
  const clearSession = vi.fn(() => {
    user.value = null;
  });
  const fetchImpl = vi.fn<typeof fetch>(async (_url, init) => {
    if (init?.method === "DELETE") return new Response(null, { status });
    if (!profileAvailable) return new Response(null, { status: 404 });
    return Response.json({
      displayName: "Ari",
      publicHandle: "ari-12345678",
      newGamePlusLevel: 1,
      completedSessionCount: 0,
      isDemo: false,
      heroes: [],
      runs: [],
      page: 1,
      pageSize: 20,
      totalCount: 0,
    });
  });
  useAuth.mockReturnValue({ ready, user, clearSession });
  useGateway.mockReturnValue(
    createGatewayClient({
      baseUrl: "/",
      apiVersion: "v1",
      getToken: () => (user.value ? "test-token" : null),
      fetchImpl,
      correlationIdFactory: () => "account-test",
    }),
  );
  vi.stubGlobal("useSeoMeta", vi.fn());
  vi.stubGlobal("useRoute", () => ({ query: {} }));
  vi.stubGlobal("useState", () => ref(false));
  const page = mount(AccountPage, {
    global: { components: { UiButton, UiCheckbox, UiNotice } },
  });
  return { page, ready, user, clearSession, fetchImpl };
}

it("requires a signed-in player and confirmation, then clears the session on 204", async () => {
  const { page, ready, user, clearSession, fetchImpl } = setup(204);
  expect(page.find("form").exists()).toBe(false);
  ready.value = true;
  await flushPromises();
  expect(page.text()).toContain("Sign in to manage your account");
  expect(page.find("form").exists()).toBe(false);
  expect(fetchImpl).not.toHaveBeenCalled();

  user.value = { id: "player", username: "demo" };
  await flushPromises();
  expect(page.get("h1").text()).toBe("Ari");
  expect(page.text()).toContain("Run history");
  expect(fetchImpl).toHaveBeenCalledExactlyOnceWith(
    "/api/leaderboard/v1/players/me/profile?page=1&includeVisuals=true",
    expect.objectContaining({
      headers: expect.objectContaining({ Authorization: "Bearer test-token" }),
    }),
  );
  fetchImpl.mockClear();
  expect(page.get("button").attributes("disabled")).toBeDefined();
  await page.get("form").trigger("submit");
  expect(fetchImpl).not.toHaveBeenCalled();

  await page.get("input").setValue(true);
  await page.get("form").trigger("submit");
  await flushPromises();
  expect(useGateway).toHaveBeenCalledWith({ authenticated: true });
  expect(fetchImpl).toHaveBeenCalledExactlyOnceWith(
    "/api/player/v1/me/account?confirm=true",
    expect.objectContaining({
      method: "DELETE",
      headers: expect.objectContaining({ Authorization: "Bearer test-token" }),
    }),
  );
  expect(clearSession).toHaveBeenCalledOnce();
  expect(page.find("form").exists()).toBe(false);
  expect(page.text()).not.toContain("Run history");
  expect(page.get('[role="status"]').text()).toContain("Your account has been deleted");
  page.unmount();
});

it("keeps account deletion accessible when the profile is unavailable", async () => {
  const { page, ready, user } = setup(204, false);
  ready.value = true;
  user.value = { id: "player", username: "demo" };
  await flushPromises();

  expect(page.text()).toContain("Could not load your profile");
  expect(page.get("form h2").text()).toBe("Delete my account");
  page.unmount();
});

it("keeps the player signed in and explains a session conflict", async () => {
  const { page, ready, user, clearSession } = setup(409);
  ready.value = true;
  user.value = { id: "player", username: "demo" };
  await flushPromises();
  await page.get("input").setValue(true);
  await page.get("form").trigger("submit");
  await flushPromises();

  expect(page.get('[role="alert"]').text()).toContain("End or abandon all open game sessions");
  expect(clearSession).not.toHaveBeenCalled();
  expect(page.get("button").attributes("disabled")).toBeUndefined();
  page.unmount();
});
