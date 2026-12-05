import { z } from "zod";

const emptyToUndefined = (value) =>
  value === "" || value == null ? undefined : value;

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .max(254, "Use 254 characters or fewer.");

const nameField = z
  .string()
  .trim()
  .min(2, "Enter the operator's full name.")
  .max(80, "Use 80 characters or fewer.");

const passwordField = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");

const phoneField = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .regex(
      /^(?:\+?88)?01[3-9]\d{8}$/,
      "Enter a valid Bangladeshi mobile number, for example 01712345678.",
    )
    .optional(),
);

const branchField = z
  .string()
  .trim()
  .regex(/^[a-f0-9]{24}$/i, "Choose a branch.");

export const createOperatorSchema = z.object({
  name: nameField,
  email: emailField,
  phone: phoneField,
  password: passwordField,
  branchId: branchField,
});

export const updateOperatorSchema = z.object({
  name: nameField,
  phone: phoneField,
  branchId: branchField,
});
