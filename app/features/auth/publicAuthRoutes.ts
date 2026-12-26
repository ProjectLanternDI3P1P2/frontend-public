import type { RouteLocationNormalized } from "vue-router";
import { isSignInPath, resolveSignInRedirect, signInRoute } from "./authRedirect";

export function publicAuthRedirect(
  route: Pick<RouteLocationNormalized, "path" | "fullPath" | "query">,
  authenticated: boolean,
) {
  if (isSignInPath(route.path)) {
    return authenticated ? resolveSignInRedirect(route.query.redirect) : undefined;
  }

  const path = route.path.toLowerCase();
  if (!authenticated && (path === "/account" || path.startsWith("/account/"))) {
    return signInRoute(route.fullPath);
  }
}
