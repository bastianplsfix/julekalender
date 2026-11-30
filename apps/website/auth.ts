import { APIError, createAuthMiddleware } from "better-auth/api";
import { defineAuth } from "void/auth";
import { accessCodeError } from "./src/access";

export default defineAuth(({ defaults }) => ({
  ...defaults,
  emailAndPassword: {
    ...defaults.emailAndPassword,
    enabled: true,
    requireEmailVerification: false,
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") return;

      const body = ctx.body;
      const code = body && typeof body === "object" && "code" in body ? body.code : undefined;
      const error = accessCodeError(code);
      if (error) throw new APIError("BAD_REQUEST", { message: error });

      // Koden skal sjekkes, ikke lagres på brukeren.
      if (body && typeof body === "object") delete body.code;
    }),
  },
}));
