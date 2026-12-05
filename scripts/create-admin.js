const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const ROUNDS = 12;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function loadEnvFile(file) {
  if (!fs.existsSync(file)) {
    return;
  }
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const separator = trimmed.indexOf("=");
    if (separator === -1) {
      continue;
    }
    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function fail(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

function readArgs(argv) {
  const [email, password, ...nameParts] = argv;
  return {
    email: String(email || "").trim().toLowerCase(),
    password: String(password || ""),
    name: nameParts.join(" ").trim() || "Administrator",
  };
}

function validate({ email, password }) {
  if (!EMAIL_PATTERN.test(email)) {
    fail("Provide a valid email address.");
  }
  if (password.length < 8 || password.length > 72) {
    fail("Password must be between 8 and 72 characters.");
  }
  if (!/[A-Za-z]/.test(password)) {
    fail("Password must include at least one letter.");
  }
  if (!/\d/.test(password)) {
    fail("Password must include at least one number.");
  }
}

async function main() {
  loadEnvFile(path.join(process.cwd(), ".env.local"));

  const input = readArgs(process.argv.slice(2));
  validate(input);

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    fail("MONGODB_URI is not set. Add it to .env.local or export it.");
  }

  const userSchema = new mongoose.Schema(
    {
      name: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 80,
      },
      email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        maxlength: 254,
      },
      passwordHash: {
        type: String,
        select: false,
      },
      googleId: {
        type: String,
        unique: true,
        sparse: true,
      },
      role: {
        type: String,
        required: true,
        enum: ["customer", "operator", "admin"],
        default: "customer",
      },
      status: {
        type: String,
        required: true,
        enum: ["active", "suspended", "deactivated"],
        default: "active",
      },
      phone: {
        type: String,
        trim: true,
        default: null,
      },
      picture: {
        type: String,
        trim: true,
        maxlength: 500,
        default: null,
      },
      branch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Branch",
        default: null,
      },
      sessionVersion: {
        type: Number,
        default: 0,
      },
    },
    { timestamps: true },
  );

  const User = mongoose.models.User || mongoose.model("User", userSchema);
  const passwordHash = await bcrypt.hash(input.password, ROUNDS);

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });

  const existing = await User.findOne({ email: input.email });

  if (existing) {
    await User.updateOne(
      { _id: existing._id },
      {
        $set: {
          name: input.name,
          role: "admin",
          status: "active",
          branch: null,
          passwordHash,
        },
        $inc: { sessionVersion: 1 },
      },
    );
    console.log(`Updated ${input.email} as an active administrator.`);
  } else {
    await User.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: "admin",
      status: "active",
    });
    console.log(`Created administrator ${input.email}.`);
  }

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  try {
    await mongoose.disconnect();
  } catch {}
  process.exit(1);
});
