import type { ComponentProps } from "react";

// Cross the public/private boundary with a full page load. Analytics scripts
// already loaded on the marketing site must not follow a client-side transition.
export function PrivateLink(props: ComponentProps<"a">) {
  return <a {...props} />;
}
