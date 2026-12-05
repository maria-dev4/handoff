import { z } from "zod";

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .max(254, "Use 254 characters or fewer.");

const passwordField = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");

const nameField = z
  .string()
  .trim()
  .min(2, "Enter your full name.")
  .max(80, "Use 80 characters or fewer.");

const phoneField = z
  .string()
  .trim()
  .regex(
    /^(?:\+?88)?01[3-9]\d{8}$/,
    "Enter a valid Bangladeshi mobile number, for example 01712345678.",
  );

const optionalPhoneField = z.preprocess(
  (value) => (value === "" || value == null ? undefined : value),
  phoneField.optional(),
);

const optionalPictureField = z.preprocess(
  (value) => (value === "" || value == null ? undefined : value),
  z
    .string()
    .trim()
    .max(500, "Use 500 characters or fewer.")
    .url("Enter a valid image URL.")
    .refine(
      (value) => /^https?:\/\//i.test(value),
      "Use an http or https image URL.",
    )
    .optional(),
);

export const signupSchema = z
  .object({
    name: nameField,
    email: emailField,
    phone: phoneField,
    password: passwordField,
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password."),
});

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "This reset link is invalid."),
    password: passwordField,
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const profileSchema = z.object({
  name: nameField,
  phone: optionalPhoneField,
  picture: optionalPictureField,
});
