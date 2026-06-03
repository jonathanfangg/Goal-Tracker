export type RecapViewEvent = {
  groupId: string;
  profileId: string;
  weekStartDate: string;
};

// V1 placeholder: emit a structured server-side log for instrumentation.
// Phase 9 will decide whether events are database- or provider-backed and
// can replace this implementation without changing call sites.
export function recordRecapView(event: RecapViewEvent) {
  console.info("[instrumentation] recap_viewed", event);
}
