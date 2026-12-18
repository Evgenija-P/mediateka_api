import { z } from "zod";

const emailSchema = z.email().toLowerCase();

// bcrypt reads only the first 72 bytes of a password.
const MAX_PASSWORD_BYTES = 72;

export const registerSchema = z.strictObject({
  email: emailSchema,
  password: z
    .string()
    .min(8)
    .refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, {
      error: `Too big: expected password to have at most ${MAX_PASSWORD_BYTES} bytes`,
    }),
});

export const loginSchema = z.strictObject({
  email: emailSchema,
  password: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
