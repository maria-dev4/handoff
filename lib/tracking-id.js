import { randomInt } from "node:crypto";

const PREFIX = "BEC";
const SUFFIX_LENGTH = 8;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateTrackingId() {
  let suffix = "";

  for (let index = 0; index < SUFFIX_LENGTH; index += 1) {
    suffix += ALPHABET[randomInt(ALPHABET.length)];
  }

  return `${PREFIX}-${suffix}`;
}
