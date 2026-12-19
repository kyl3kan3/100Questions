const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function assertUserId(userId: string): void {
  if (!userId.trim() || userId.length > 255) {
    throw new Error("Invalid user ID");
  }
}

export function assertRunId(runId: string): void {
  if (!UUID_PATTERN.test(runId)) {
    throw new Error("Invalid run ID");
  }
}
