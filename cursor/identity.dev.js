// Runtime twin of identity.dev.ts for bundlers that resolve the .js import in identity.ts.
// Keep values in sync with identity.dev.ts (the file you should edit).

/** @type {null | { sub: string, email: string, name?: string, teamId?: number, teamRole?: "admin" | "member" }} */
export const DEV_VIEWER = {
  sub: 'user:dev',
  email: 'dev@example.com',
  name: 'Dev Viewer',
  teamId: 1,
  teamRole: 'admin',
}
