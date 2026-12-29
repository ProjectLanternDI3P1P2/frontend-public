# ADR-FE-017 — Resilience and Degraded User Experience

**Status:** Proposed

## Context

The game client already has this decision (ADR-FE-017 in its repository). The public site had
none: a read from a silent Gateway waited for as long as the browser allowed, and one 503 was
enough to show an error.

## Decision

| Situation | What the visitor sees |
| --- | --- |
| Transient failure of a read (network, timeout, 5xx) | Nothing if a retry succeeds, else the screen's error state with a Retry button. |
| Silent Gateway | The same error state after the attempts below, never an endless loading state. |
| Answer cut before its end | A failed attempt, never an empty result. |
| Browser offline | A "Connection lost" notice until the network is back. |
| Command (sign-in session, account deletion) | Sent once: its outcome may be unknown. |

`app/shared/utils/gateway.ts` retries `GET` only:

| Where | Attempts | Timeout per attempt |
| --- | --- | --- |
| Browser | 3, about 250 then 500 ms apart, with jitter | 10 s |
| Server render | 2 | 5 s |

The server render is shorter because the visitor has nothing on screen while it runs. Each
retry in the browser is logged as `gateway.retry` with its cause, since it hides a degradation.

## Consequences

- Worst case before the error state: about 31 s in the browser and 10 s for a server render.
- Retries during a server render are not counted: `gateway.retry` is a browser signal.
- The transport code is close to the game client's: the repositories share no package
  (ADR-FE-007), so a change of policy is made in both.

## Alternatives Considered

- A Retry button only: rejected, most transient failures last less than a second.
- Retrying commands: rejected, a first attempt that timed out may have been applied.
- The browser's values for the server render: rejected, up to 31 s of blank page.
