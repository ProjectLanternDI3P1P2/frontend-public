import { useAuth } from "~/features/auth/composables/useAuth";
import { publicAuthRedirect } from "~/features/auth/publicAuthRoutes";

export default defineNuxtRouteMiddleware((to) => {
  if (!import.meta.client) return;

  const { ready, isAuthenticated } = useAuth();
  if (!ready.value) return;

  const redirect = publicAuthRedirect(to, isAuthenticated.value);
  if (redirect) return navigateTo(redirect, { replace: true });
});
