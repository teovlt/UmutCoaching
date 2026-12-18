/**
 * The two kinds of /admin accounts (same model as JSXpress):
 * - `admin`, the client (Umut): content, messages and accounts, nothing technical;
 * - `dev`, the developer who builds and hosts the site: everything, including the backups.
 * The API enforces this; /admin only hides what an account cannot use.
 * Keep in step with src/lib/admin/roles.ts (the browser side).
 */
export const roles = ["admin", "dev"] as const;

export type Role = (typeof roles)[number];

export const isRole = (value: unknown): value is Role => roles.includes(value as Role);

export const isDev = (role: string | null | undefined) => role === "dev";

/** Whether an account can create or remove an account of `target` role: a dev any, an admin only admins. */
export const canManageRole = (actorRole: string | null | undefined, target: unknown) =>
  isRole(target) && (isDev(actorRole) || target === "admin");

export const MIN_PASSWORD_LENGTH = 12;
