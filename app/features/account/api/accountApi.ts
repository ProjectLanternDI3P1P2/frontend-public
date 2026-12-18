import { useGateway } from "~/shared/composables/useGateway";

export function useAccountApi() {
  const gateway = useGateway({ authenticated: true });

  return {
    deleteAccount: () =>
      gateway.request<undefined>({
        method: "DELETE",
        path: "player/me/account",
        query: { confirm: true },
      }),
  };
}
