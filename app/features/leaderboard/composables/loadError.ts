import { GatewayError } from "~/shared/utils/gateway";
import { RankingSort } from "../types";

export const INVALID_SORT_ERROR =
  "This statistic is unavailable for sorting. Choose a different sort.";

export function isRejectedSort(cause: unknown, sort: string): boolean {
  return (
    sort !== RankingSort.SCORE &&
    cause instanceof GatewayError &&
    cause.status === 400
  );
}

/** Shown whenever the failure carries no usable explanation. */
export const GENERIC_LOAD_ERROR =
  "The service did not answer. Check your connection and try again.";

/** A readable, never empty, reason for a failed read; never a stack trace. */
export function describeLoadError(cause: unknown): string {
  const message = cause instanceof GatewayError ? cause.message.trim() : "";
  return message || GENERIC_LOAD_ERROR;
}
