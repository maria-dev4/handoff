import { z } from "zod";
import { DIVISIONS, DISTRICTS_BY_DIVISION } from "@/config/locations";

const emptyToUndefined = (value) =>
  value === "" || value == null ? undefined : value;

const requiredText = (label, min, max) =>
  z
    .string()
    .trim()
    .min(min, `Enter ${label}.`)
    .max(max, `Use ${max} characters or fewer.`);

const divisionField = z
  .string()
  .trim()
  .refine((value) => DIVISIONS.includes(value), "Choose a division.");

const districtField = z
  .string()
  .trim()
  .min(1, "Choose a district.")
  .max(40, "Use 40 characters or fewer.");

const latitudeField = z.preprocess(
  emptyToUndefined,
  z.coerce
    .number()
    .min(-90, "Latitude must be between -90 and 90.")
    .max(90, "Latitude must be between -90 and 90.")
    .optional(),
);

const longitudeField = z.preprocess(
  emptyToUndefined,
  z.coerce
    .number()
    .min(-180, "Longitude must be between -180 and 180.")
    .max(180, "Longitude must be between -180 and 180.")
    .optional(),
);

export const branchSchema = z
  .object({
    name: requiredText("a branch name", 2, 80),
    code: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9-]{2,12}$/, "Use 2-12 letters, numbers or hyphens.")
      .transform((value) => value.toUpperCase()),
    division: divisionField,
    district: districtField,
    address: requiredText("the address", 5, 200),
    phone: z
      .string()
      .trim()
      .regex(
        /^(?:\+?88)?01[3-9]\d{8}$/,
        "Enter a valid Bangladeshi mobile number, for example 01712345678.",
      ),
    lat: latitudeField,
    lng: longitudeField,
    isActive: z.preprocess(
      (value) => value === "on" || value === "true" || value === true,
      z.boolean(),
    ),
  })
  .superRefine((data, ctx) => {
    const districts = DISTRICTS_BY_DIVISION[data.division] || [];
    if (!districts.includes(data.district)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["district"],
        message: "Choose a district within the selected division.",
      });
    }
    const hasLat = data.lat != null;
    const hasLng = data.lng != null;
    if (hasLat !== hasLng) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["lat"],
        message: "Provide both latitude and longitude, or leave both blank.",
      });
    }
  });

export const branchStatusSchema = z.object({
  isActive: z.preprocess(
    (value) => value === "on" || value === "true" || value === true,
    z.boolean(),
  ),
});
