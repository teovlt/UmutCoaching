// Roles of the /admin accounts, browser side. Same rules as
// server/src/utils/roles.ts, which the API enforces: this file only decides
// what to show (D44).

export type Role = "admin" | "dev";

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  role: Role;
  createdAt: string;
}

export const roleLabels: Record<Role, string> = {
  admin: "Administrateur",
  dev: "Développeur",
};

export const isDev = (role: string | null | undefined) => role === "dev";

/** A dev can add or remove any account, an admin only admin accounts */
export const canManageRole = (actor: string | null | undefined, target: Role) => isDev(actor) || target === "admin";

export const MIN_PASSWORD_LENGTH = 12;
