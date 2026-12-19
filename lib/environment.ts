/** Preview deployments must opt into separate resources; never inherit production credentials. */
export function environmentValue(name: string): string | undefined {
  return (
    process.env[
      process.env.VERCEL_ENV === "preview" ? `PREVIEW_${name}` : name
    ]?.trim() || undefined
  );
}

export function applicationOrigin() {
  if (process.env.VERCEL_ENV === "preview") {
    const origin =
      process.env.PREVIEW_APP_URL ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : undefined);
    if (!origin) throw new Error("Preview application URL is unavailable");
    return new URL(origin).origin;
  }
  return new URL(
    process.env.APP_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "https://100questionsai.com",
  ).origin;
}
