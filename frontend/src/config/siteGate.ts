/**
 * TEMPORARY site access gate.
 *
 * To turn it off: set `enabled: false`.
 * To remove it entirely: delete this file and `components/common/SiteGate.tsx`,
 * and remove the <SiteGate> wrapper in `main.tsx`.
 *
 * The password is stored only as a SHA-256 hash, because this repository and the
 * site's JavaScript are public. To change it, generate a new hash with:
 *   node -e 'console.log(require("crypto").createHash("sha256").update("NEW_PASSWORD").digest("hex"))'
 *
 * This is a client-side gate: it hides the site from casual visitors, but it is not
 * real security. Anyone who reads the bundle can bypass it, and the API is not covered.
 */
export const SITE_GATE = {
  enabled: true,
  email: 'molabsc@gmail.com',
  passwordSha256: '18c98cfd3c76cb9d345111b75b6509311674b84caebc7e9e1455f9ac386f629a',
  sessionHours: 5,
  storageKey: 'invoiceindex_site_gate_until',
};
