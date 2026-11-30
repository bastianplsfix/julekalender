import { APIError, createAuthMiddleware } from "better-auth/api";
import { defineAuth } from "void/auth";
import { accessCodeError, sharedPassword } from "./src/access";

export default defineAuth(({ defaults }) => ({
  ...defaults,
  emailAndPassword: {
    ...defaults.emailAndPassword,
    enabled: true,
    requireEmailVerification: false,
    // Koden er kortere enn Better Auths standard på 8 tegn.
    minPasswordLength: sharedPassword().length,
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (
        ctx.path === "/change-password" ||
        ctx.path === "/request-password-reset" ||
        ctx.path === "/reset-password"
      ) {
        throw new APIError("BAD_REQUEST", {
          message: "Innloggingen bruker koden, ikke et eget passord.",
        });
      }
      if (ctx.path !== "/sign-up/email" && ctx.path !== "/sign-in/email") return;

      const body = ctx.body;
      if (!body || typeof body !== "object") {
        throw new APIError("BAD_REQUEST", { message: "Skriv inn koden." });
      }

      const secret =
        ctx.path === "/sign-up/email" && "code" in body
          ? body.code
          : "password" in body
            ? body.password
            : undefined;
      const error = accessCodeError(secret);
      if (error) throw new APIError("BAD_REQUEST", { message: error });

      body.password = sharedPassword();
      if ("code" in body) delete body.code;

      if (ctx.path === "/sign-in/email")
        await useSharedPassword(ctx as { context: AuthContext }, body);
    }),
  },
}));

/** Lar eldre kontoer, som ble laget med eget passord, logge inn med koden. */
async function useSharedPassword(
  ctx: { context: AuthContext },
  body: { email?: unknown },
): Promise<void> {
  const email = typeof body.email === "string" ? body.email.toLowerCase() : "";
  const found = await ctx.context.internalAdapter.findUserByEmail(email, { includeAccounts: true });
  if (!found) throw new APIError("UNAUTHORIZED", { message: "Ingen konto med den e-posten." });

  const stored = found.accounts.find((account) => account.providerId === "credential")?.password;
  const password = sharedPassword();
  if (stored && (await ctx.context.password.verify({ hash: stored, password }))) return;
  await ctx.context.internalAdapter.updatePassword(
    found.user.id,
    await ctx.context.password.hash(password),
  );
}

interface AuthContext {
  password: {
    hash: (password: string) => Promise<string>;
    verify: (input: { hash: string; password: string }) => Promise<boolean>;
  };
  internalAdapter: {
    findUserByEmail: (
      email: string,
      options?: { includeAccounts?: boolean },
    ) => Promise<{
      user: { id: string };
      accounts: { providerId: string; password?: string | null }[];
    } | null>;
    updatePassword: (userId: string, password: string) => Promise<void>;
  };
}
