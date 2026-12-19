/** Keep purchase identifiers, private reports and account URLs out of analytics. */
export function isPrivatePage(pathname: string) {
  return /^\/(auth|checkout|billing|runs|dashboard|ops|share)(\/|$)/.test(pathname);
}
