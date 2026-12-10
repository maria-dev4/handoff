import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

const navigation = vi.hoisted(() => {
  class RedirectError extends Error {
    constructor(url) {
      super(`redirect:${url}`);
      this.name = "RedirectError";
      this.url = url;
    }
  }

  class NotFoundError extends Error {
    constructor() {
      super("not found");
      this.name = "NotFoundError";
    }
  }

  return {
    RedirectError,
    NotFoundError,
    redirect(url) {
      throw new RedirectError(url);
    },
    notFound() {
      throw new NotFoundError();
    },
  };
});

const requestState = vi.hoisted(() => ({ token: null, ip: 1 }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name) =>
      name === "handoff_session" && requestState.token
        ? { value: requestState.token }
        : undefined,
    set: () => {},
    delete: () => {},
  }),
  headers: async () => ({
    get: (name) =>
      name === "x-forwarded-for"
        ? `198.51.100.${requestState.ip++}`
        : null,
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: navigation.redirect,
  notFound: navigation.notFound,
}));

vi.mock("next/cache", () => ({
  revalidatePath: () => {},
}));

const systemBinary = process.env.MONGOMS_SYSTEM_BINARY;
const shouldRun = Boolean(
  systemBinary || process.env.CI || process.env.RUN_DB_TESTS === "1",
);
const suite = shouldRun ? describe : describe.skip;

const ACTOR_KEYS = [
  "visitor",
  "customerA",
  "customerB",
  "operatorA",
  "operatorB",
  "admin",
  "suspended",
];

const ACTIVE_ROLES = [
  "customerA",
  "customerB",
  "operatorA",
  "operatorB",
  "admin",
];

const ALL_ROLES = ["visitor", ...ACTIVE_ROLES, "suspended"];
const CUSTOMER_ROLES = ["customerA", "customerB"];
const STAFF_ROLES = ["operatorA", "operatorB", "admin"];

const APP_ROOT = path.join(process.cwd(), "app");
const API_ROOT = path.join(APP_ROOT, "api");

const TOP_LEVEL_KEYS = [
  "trackingId",
  "status",
  "bookedAt",
  "estimatedDeliveryDate",
  "origin",
  "destination",
  "currentBranch",
  "events",
];

const BRANCH_KEYS = ["name", "code", "district", "division"];
const EVENT_KEYS = ["status", "at", "branch"];

function walkFiles(directory, names) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      return walkFiles(full, names);
    }

    return names.has(entry.name) ? [full] : [];
  });
}

function relativePath(file) {
  return path.relative(process.cwd(), file).split(path.sep).join("/");
}

function rolesFromSource(source) {
  const roles = [];

  for (const match of source.matchAll(/requireRole\(([^)]*)\)/g)) {
    for (const argument of match[1].matchAll(/"([^"]+)"/g)) {
      roles.push(argument[1]);
    }
  }

  return [...new Set(roles)].sort();
}

function expectedPageRoles(file) {
  if (file.startsWith("app/(admin)/")) {
    return ["admin"];
  }

  if (file.startsWith("app/(operator)/")) {
    return ["operator"];
  }

  if (file.startsWith("app/(customer)/")) {
    return ["customer"];
  }

  return [];
}

function collectKeys(value, keys = new Set()) {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectKeys(item, keys);
    }
    return keys;
  }

  if (value && typeof value === "object" && !(value instanceof Date)) {
    for (const [key, child] of Object.entries(value)) {
      keys.add(key);
      collectKeys(child, keys);
    }
  }

  return keys;
}

async function errorOf(promise) {
  return promise.then(
    () => null,
    (error) => error,
  );
}

function makeForm(fields = {}) {
  const form = new FormData();

  for (const [key, value] of Object.entries(fields)) {
    form.set(key, String(value));
  }

  return form;
}

function isDenied(result) {
  const message = String(result?.message || "");

  return [
    /session has expired/i,
    /do not have permission/i,
    /need to sign in/i,
    /only pay for your own parcels/i,
  ].some((pattern) => pattern.test(message));
}

suite("role by endpoint authorization matrix", () => {
  let mongod;
  let db;
  let currentUser;
  let sessionToken;
  let roleHelpers;
  let parcelService;
  let trackingService;
  let paymentService;
  let dashboardService;
  let operatorService;
  let transitionService;
  let codService;
  let policy;
  let Branch;
  let User;
  let Payment;
  let AppError;
  let actionModules;
  let apiModules;

  const state = {
    branches: {},
    actors: {},
    roles: {},
    tokens: {},
    parcels: {},
  };

  function bookingInput(origin, destination, overrides = {}) {
    return {
      originBranch: String(origin._id),
      destinationBranch: String(destination._id),
      receiverName: "Rahim Uddin",
      receiverPhone: "01712345678",
      receiverAddress: "House 12, Road 7, Dhanmondi",
      weightKg: 1,
      paymentMethod: "prepaid",
      productAmount: 0,
      ...overrides,
    };
  }

  function createParcelFor(customer, origin, destination, overrides = {}) {
    return parcelService.createParcel(
      customer,
      bookingInput(origin, destination, overrides),
    );
  }

  async function freshParcel(overrides = {}) {
    return createParcelFor(
      state.actors.customerA,
      state.branches.A,
      state.branches.B,
      overrides,
    );
  }

  async function seedDatabase() {
    const branchA = await Branch.create({
      name: "Dhaka Central",
      code: "DHK-01",
      division: "Dhaka",
      district: "Dhaka",
      address: "House 1, Road 1, Motijheel",
      phone: "01712345678",
      isActive: true,
    });
    const branchB = await Branch.create({
      name: "Chattogram Hub",
      code: "CTG-01",
      division: "Chattogram",
      district: "Chattogram",
      address: "Agrabad, Chattogram",
      phone: "01812345678",
      isActive: true,
    });

    state.branches = { A: branchA, B: branchB };

    const [customerA, customerB, operatorA, operatorB, admin, suspended] =
      await User.create([
        {
          name: "Customer A",
          email: "customer.a@example.com",
          role: "customer",
          status: "active",
        },
        {
          name: "Customer B",
          email: "customer.b@example.com",
          role: "customer",
          status: "active",
        },
        {
          name: "Operator A",
          email: "operator.a@example.com",
          role: "operator",
          status: "active",
          branch: branchA._id,
        },
        {
          name: "Operator B",
          email: "operator.b@example.com",
          role: "operator",
          status: "active",
          branch: branchB._id,
        },
        {
          name: "Admin",
          email: "admin@example.com",
          role: "admin",
          status: "active",
        },
        {
          name: "Suspended Customer",
          email: "suspended@example.com",
          role: "customer",
          status: "suspended",
        },
      ]);

    state.actors = {
      customerA,
      customerB,
      operatorA,
      operatorB,
      admin,
      suspended,
    };

    state.roles = {
      visitor: null,
      customerA: "customer",
      customerB: "customer",
      operatorA: "operator",
      operatorB: "operator",
      admin: "admin",
      suspended: "customer",
    };

    state.tokens = {
      customerA: await sessionToken.signSession({
        userId: customerA._id.toString(),
        role: customerA.role,
        sessionVersion: customerA.sessionVersion ?? 0,
      }),
      customerB: await sessionToken.signSession({
        userId: customerB._id.toString(),
        role: customerB.role,
        sessionVersion: customerB.sessionVersion ?? 0,
      }),
      operatorA: await sessionToken.signSession({
        userId: operatorA._id.toString(),
        role: operatorA.role,
        sessionVersion: operatorA.sessionVersion ?? 0,
      }),
      operatorB: await sessionToken.signSession({
        userId: operatorB._id.toString(),
        role: operatorB.role,
        sessionVersion: operatorB.sessionVersion ?? 0,
      }),
      admin: await sessionToken.signSession({
        userId: admin._id.toString(),
        role: admin.role,
        sessionVersion: admin.sessionVersion ?? 0,
      }),
      suspended: await sessionToken.signSession({
        userId: suspended._id.toString(),
        role: suspended.role,
        sessionVersion: suspended.sessionVersion ?? 0,
      }),
    };

    state.parcels.ownA = await createParcelFor(customerA, branchA, branchA);
    state.parcels.ownB = await createParcelFor(customerB, branchB, branchB);

    await Payment.create([
      {
        parcel: state.parcels.ownA._id,
        customer: customerA._id,
        amount: 60,
        currency: "BDT",
        provider: "sslcommerz",
        tranId: "PAY-MATRIX-A",
        status: "pending",
      },
      {
        parcel: state.parcels.ownB._id,
        customer: customerB._id,
        amount: 60,
        currency: "BDT",
        provider: "sslcommerz",
        tranId: "PAY-MATRIX-B",
        status: "pending",
      },
    ]);
  }

  const emptyForm = () => makeForm();
  const profileForm = () =>
    makeForm({ name: "Matrix User", phone: "01712345678", picture: "" });
  const bookingForm = () => makeForm(bookingInput(state.branches.A, state.branches.B));
  const trackingForm = () => makeForm({ trackingId: state.parcels.ownA.trackingId });
  const cancelForm = async () => {
    const parcel = await freshParcel();
    return makeForm({ parcelId: String(parcel._id) });
  };
  const initiationForm = async () => {
    const parcel = await freshParcel();
    return makeForm({ parcelId: String(parcel._id) });
  };

  const actionMatrix = [
    { module: "auth", name: "signupAction", allow: ALL_ROLES, form: emptyForm },
    { module: "auth", name: "loginAction", allow: ALL_ROLES, form: emptyForm },
    {
      module: "auth",
      name: "forgotPasswordAction",
      allow: ALL_ROLES,
      form: emptyForm,
    },
    {
      module: "auth",
      name: "resetPasswordAction",
      allow: ALL_ROLES,
      form: emptyForm,
    },
    { module: "auth", name: "logoutAction", allow: ALL_ROLES, form: null },
    {
      module: "tracking",
      name: "trackParcelAction",
      allow: ALL_ROLES,
      form: trackingForm,
    },
    {
      module: "profile",
      name: "updateProfileAction",
      allow: ACTIVE_ROLES,
      form: profileForm,
    },
    {
      module: "parcels",
      name: "createParcelAction",
      allow: CUSTOMER_ROLES,
      form: bookingForm,
    },
    {
      module: "parcels",
      name: "cancelParcelAction",
      allow: ["customerA", "admin"],
      form: cancelForm,
    },
    {
      module: "payments",
      name: "initiatePaymentAction",
      allow: ["customerA"],
      form: initiationForm,
    },
    {
      module: "operator",
      name: "operatorTransitionAction",
      allow: STAFF_ROLES,
      form: emptyForm,
    },
    {
      module: "operator",
      name: "recordCodCollectionAction",
      allow: STAFF_ROLES,
      form: emptyForm,
    },
    {
      module: "admin",
      name: "createBranchAction",
      allow: ["admin"],
      form: emptyForm,
    },
    {
      module: "admin",
      name: "updateBranchAction",
      allow: ["admin"],
      form: emptyForm,
    },
    {
      module: "admin",
      name: "toggleBranchStatusAction",
      allow: ["admin"],
      form: emptyForm,
    },
    {
      module: "admin",
      name: "createOperatorAction",
      allow: ["admin"],
      form: emptyForm,
    },
    {
      module: "admin",
      name: "updateOperatorAction",
      allow: ["admin"],
      form: emptyForm,
    },
    {
      module: "admin",
      name: "setUserStatusAction",
      allow: ["admin"],
      form: emptyForm,
    },
  ];

  const apiMatrix = [
    {
      path: "app/api/auth/google/route.js",
      status: 307,
      call: () => apiModules.googleStart.GET(),
    },
    {
      path: "app/api/auth/google/callback/route.js",
      status: 307,
      call: () =>
        apiModules.googleCallback.GET({
          url: "http://localhost:3000/api/auth/google/callback",
          cookies: { get: () => undefined },
        }),
    },
    {
      path: "app/api/payments/sslcommerz/ipn/route.js",
      status: 200,
      call: () =>
        apiModules.ipn.POST(
          new Request("http://localhost:3000/api/payments/sslcommerz/ipn", {
            method: "POST",
            body: new FormData(),
          }),
        ),
    },
    {
      path: "app/api/payments/sslcommerz/success/route.js",
      status: 303,
      call: () =>
        apiModules.success.POST(
          new Request("http://localhost:3000/api/payments/sslcommerz/success", {
            method: "POST",
            body: new FormData(),
          }),
        ),
    },
    {
      path: "app/api/payments/sslcommerz/fail/route.js",
      status: 303,
      call: () =>
        apiModules.fail.POST(
          new Request("http://localhost:3000/api/payments/sslcommerz/fail", {
            method: "POST",
            body: new FormData(),
          }),
        ),
    },
    {
      path: "app/api/payments/sslcommerz/cancel/route.js",
      status: 303,
      call: () =>
        apiModules.cancel.POST(
          new Request("http://localhost:3000/api/payments/sslcommerz/cancel", {
            method: "POST",
            body: new FormData(),
          }),
        ),
    },
  ];

  async function invokeAction(entry) {
    const formData = entry.form ? await entry.form() : null;
    const module = actionModules[entry.module];

    try {
      const result =
        entry.name === "logoutAction"
          ? await module.logoutAction()
          : await module[entry.name]({}, formData);
      return result ?? { ok: true };
    } catch (error) {
      if (error instanceof navigation.RedirectError) {
        return { ok: true, redirect: error.url };
      }

      if (error instanceof AppError) {
        return { ok: false, message: error.message, status: error.status };
      }

      throw error;
    }
  }

  async function expectDenied(promise, status) {
    const error = await errorOf(promise);
    expect(error).toBeInstanceOf(AppError);
    expect(error.status).toBe(status);
  }

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined,
    );
    process.env.MONGODB_URI = mongod.getUri("handoff-authorization-matrix-test");
    process.env.SESSION_SECRET = "authorization-matrix-session-secret";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.SSLCOMMERZ_STORE_ID;
    delete process.env.SSLCOMMERZ_STORE_PASSWORD;

    db = await import("@/lib/db");
    currentUser = await import("@/lib/auth/current-user");
    sessionToken = await import("@/lib/auth/session-token");
    roleHelpers = await import("@/lib/roles");
    parcelService = await import("@/services/parcel-service");
    trackingService = await import("@/services/tracking-service");
    paymentService = await import("@/services/payment-service");
    dashboardService = await import("@/services/dashboard-service");
    operatorService = await import("@/services/operator-service");
    transitionService = await import("@/services/parcel-transitions");
    codService = await import("@/services/cod-service");
    policy = await import("@/lib/policy");
    Branch = (await import("@/models/Branch")).default;
    User = (await import("@/models/User")).default;
    Payment = (await import("@/models/Payment")).default;
    AppError = (await import("@/lib/errors")).AppError;
    actionModules = {
      auth: await import("@/actions/auth"),
      tracking: await import("@/actions/tracking"),
      profile: await import("@/actions/profile"),
      parcels: await import("@/actions/parcels"),
      payments: await import("@/actions/payments"),
      operator: await import("@/actions/operator"),
      admin: await import("@/actions/admin"),
    };
    apiModules = {
      googleStart: await import("@/app/api/auth/google/route"),
      googleCallback: await import("@/app/api/auth/google/callback/route"),
      ipn: await import("@/app/api/payments/sslcommerz/ipn/route"),
      success: await import("@/app/api/payments/sslcommerz/success/route"),
      fail: await import("@/app/api/payments/sslcommerz/fail/route"),
      cancel: await import("@/app/api/payments/sslcommerz/cancel/route"),
    };

    await db.connectDB();
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(
      collections.map((collection) => collection.deleteMany({})),
    );
    requestState.token = null;
    await seedDatabase();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  it("every page and layout declares the expected route guard", () => {
    const files = walkFiles(APP_ROOT, new Set(["page.js", "layout.js"]));

    expect(files.length).toBeGreaterThanOrEqual(30);

    for (const file of files) {
      const relative = relativePath(file);
      const source = fs.readFileSync(file, "utf8");
      const expected = expectedPageRoles(relative);
      const actual = rolesFromSource(source);

      if (relative === "app/(auth)/layout.js") {
        expect(actual).toEqual([]);
        expect(source).toContain("getCurrentUser");
        expect(source).toContain("redirect(");
        continue;
      }

      expect(actual, relative).toEqual(expected);
    }
  });

  it("public, auth and reset pages declare no role guard", () => {
    const files = walkFiles(APP_ROOT, new Set(["page.js", "layout.js"]))
      .map(relativePath)
      .filter(
        (relative) =>
          relative.startsWith("app/(public)/") ||
          relative.startsWith("app/(auth)/") ||
          relative.startsWith("app/(reset)/"),
      );

    expect(files.length).toBeGreaterThanOrEqual(7);

    for (const relative of files) {
      const source = fs.readFileSync(
        path.join(process.cwd(), relative),
        "utf8",
      );

      expect(rolesFromSource(source), relative).toEqual([]);
      expect(source, relative).not.toMatch(/requireUser\(|requireRole\(/);
    }
  });

  it("protected page guards allow exactly their role", async () => {
    const files = walkFiles(APP_ROOT, new Set(["page.js", "layout.js"]));

    for (const file of files) {
      const relative = relativePath(file);
      const roles = expectedPageRoles(relative);

      if (roles.length === 0) {
        continue;
      }

      for (const key of ACTOR_KEYS) {
        requestState.token = state.tokens[key] || null;
        const promise = currentUser.requireRole(...roles);
        const activeRole =
          key === "visitor" || key === "suspended" ? null : state.roles[key];

        if (activeRole && roles.includes(activeRole)) {
          const user = await promise;
          expect(String(user._id), `${relative} ${key}`).toBe(
            String(state.actors[key]._id),
          );
          continue;
        }

        const error = await errorOf(promise);
        expect(error, `${relative} ${key}`).toBeInstanceOf(
          navigation.RedirectError,
        );
        expect(error.url).toBe(
          activeRole ? roleHelpers.homeForRole(activeRole) : "/login",
        );
      }
    }
  });

  it("every exported server action is covered by the matrix", () => {
    const covered = new Set(
      actionMatrix.map((entry) => `${entry.module}.${entry.name}`),
    );
    const exported = Object.entries(actionModules).flatMap(
      ([moduleName, module]) =>
        Object.entries(module)
          .filter(
            ([name, value]) =>
              name.endsWith("Action") && typeof value === "function",
          )
          .map(([name]) => `${moduleName}.${name}`),
    );

    expect(exported.sort()).toEqual([...covered].sort());
  });

  for (const entry of actionMatrix) {
    it(`server action ${entry.name} matches the role matrix`, async () => {
      for (const key of ACTOR_KEYS) {
        requestState.token = state.tokens[key] || null;
        const result = await invokeAction(entry);
        const allowed = entry.allow.includes(key);

        expect(
          isDenied(result),
          `${entry.name} ${key}: ${result?.message || "allowed"}`,
        ).toBe(!allowed);
      }
    });
  }

  it("every API route is covered by the matrix", () => {
    const files = walkFiles(API_ROOT, new Set(["route.js"]))
      .map(relativePath)
      .sort();

    expect(files).toEqual(apiMatrix.map((entry) => entry.path).sort());
  });

  it("public API routes do not reject any role", async () => {
    for (const key of ACTOR_KEYS) {
      requestState.token = state.tokens[key] || null;

      for (const route of apiMatrix) {
        const response = await route.call();
        expect(response.status, `${route.path} ${key}`).toBe(route.status);
      }
    }
  });

  it("customer and operator parcel access is scoped", async () => {
    const listA = await parcelService.listParcels(state.actors.customerA);
    const listB = await parcelService.listParcels(state.actors.customerB);
    const listOperatorA = await parcelService.listParcels(
      state.actors.operatorA,
    );
    const listOperatorB = await parcelService.listParcels(
      state.actors.operatorB,
    );
    const listAdmin = await parcelService.listParcels(state.actors.admin);

    expect(listA.parcels.map((parcel) => parcel.trackingId)).toEqual([
      state.parcels.ownA.trackingId,
    ]);
    expect(listB.parcels.map((parcel) => parcel.trackingId)).toEqual([
      state.parcels.ownB.trackingId,
    ]);
    expect(listOperatorA.parcels.map((parcel) => parcel.trackingId)).toEqual([
      state.parcels.ownA.trackingId,
    ]);
    expect(listOperatorB.parcels.map((parcel) => parcel.trackingId)).toEqual([
      state.parcels.ownB.trackingId,
    ]);
    expect(
      new Set(listAdmin.parcels.map((parcel) => parcel.trackingId)),
    ).toEqual(
      new Set([
        state.parcels.ownA.trackingId,
        state.parcels.ownB.trackingId,
      ]),
    );

    const operatorPageA = await operatorService.listOperatorParcels(
      state.actors.operatorA,
      { tab: "booked_here" },
    );
    const operatorPageB = await operatorService.listOperatorParcels(
      state.actors.operatorB,
      { tab: "booked_here" },
    );

    expect(operatorPageA.parcels.map((parcel) => parcel.trackingId)).toEqual([
      state.parcels.ownA.trackingId,
    ]);
    expect(operatorPageB.parcels.map((parcel) => parcel.trackingId)).toEqual([
      state.parcels.ownB.trackingId,
    ]);

    await expectDenied(
      parcelService.getParcelForActor(
        state.actors.customerB,
        state.parcels.ownA._id,
      ),
      403,
    );
    await expectDenied(
      parcelService.getParcelForActor(
        state.actors.operatorB,
        state.parcels.ownA._id,
      ),
      403,
    );
    await expectDenied(
      parcelService.getParcelForActor(null, state.parcels.ownA._id),
      401,
    );

    const readCustomer = await parcelService.getParcelForActor(
      state.actors.customerA,
      state.parcels.ownA._id,
    );
    const readOperator = await parcelService.getParcelForActor(
      state.actors.operatorA,
      state.parcels.ownA._id,
    );

    expect(readCustomer.parcel.trackingId).toBe(state.parcels.ownA.trackingId);
    expect(readOperator.parcel.trackingId).toBe(state.parcels.ownA.trackingId);
  });

  it("operators cannot change another branch's parcel", async () => {
    await expectDenied(
      transitionService.transitionParcel(
        state.actors.operatorB,
        state.parcels.ownA._id,
        "receive_at_origin",
      ),
      403,
    );
    await expectDenied(
      transitionService.transitionParcel(
        state.actors.operatorA,
        state.parcels.ownB._id,
        "receive_at_origin",
      ),
      403,
    );
    await expectDenied(
      parcelService.cancelParcel(
        state.actors.operatorA,
        state.parcels.ownA._id,
      ),
      403,
    );
    await expectDenied(
      parcelService.cancelParcel(
        state.actors.customerB,
        state.parcels.ownA._id,
      ),
      403,
    );

    const updated = await transitionService.transitionParcel(
      state.actors.operatorA,
      state.parcels.ownA._id,
      "receive_at_origin",
    );
    const cancelled = await parcelService.cancelParcel(
      state.actors.admin,
      state.parcels.ownB._id,
    );

    expect(updated.status).toBe("received_at_origin");
    expect(cancelled.status).toBe("cancelled");
  });

  it("operators cannot collect cash for another branch's parcel", async () => {
    const codParcel = await freshParcel({
      paymentMethod: "cod",
      productAmount: 100,
    });

    await transitionService.transitionParcel(
      state.actors.operatorA,
      codParcel._id,
      "receive_at_origin",
    );
    await transitionService.transitionParcel(
      state.actors.operatorA,
      codParcel._id,
      "dispatch",
    );
    await transitionService.transitionParcel(
      state.actors.operatorB,
      codParcel._id,
      "receive_incoming",
    );
    const outForDelivery = await transitionService.transitionParcel(
      state.actors.operatorB,
      codParcel._id,
      "send_out_for_delivery",
    );

    const due = outForDelivery.cod.amountDue;

    await expectDenied(
      codService.recordCodCollection(
        state.actors.operatorA,
        codParcel._id,
        due,
      ),
      403,
    );
    await expectDenied(
      codService.recordCodCollection(
        state.actors.customerA,
        codParcel._id,
        due,
      ),
      403,
    );

    const collected = await codService.recordCodCollection(
      state.actors.operatorB,
      codParcel._id,
      due,
    );

    expect(collected.cod.collected).toBe(due);
  });

  it("customers only see their own payment history", async () => {
    const historyA = await paymentService.listCustomerPayments(
      state.actors.customerA,
    );
    const historyB = await paymentService.listCustomerPayments(
      state.actors.customerB,
    );
    const adminHistory = await paymentService.listAdminPayments(
      state.actors.admin,
    );

    expect(historyA.payments.map((payment) => payment.tranId)).toEqual([
      "PAY-MATRIX-A",
    ]);
    expect(historyB.payments.map((payment) => payment.tranId)).toEqual([
      "PAY-MATRIX-B",
    ]);
    expect(
      new Set(adminHistory.payments.map((payment) => payment.tranId)),
    ).toEqual(new Set(["PAY-MATRIX-A", "PAY-MATRIX-B"]));

    await expectDenied(
      paymentService.listCustomerPayments(state.actors.operatorA),
      403,
    );
    await expectDenied(paymentService.listCustomerPayments(null), 401);
    await expectDenied(
      paymentService.listAdminPayments(state.actors.customerA),
      403,
    );
    await expectDenied(
      paymentService.listAdminPayments(state.actors.operatorA),
      403,
    );
    await expectDenied(
      paymentService.getCustomerPaymentSummary(state.actors.operatorA),
      403,
    );

    const pendingA = await paymentService.listPendingPrepaidParcels(
      state.actors.customerA,
    );
    const pendingB = await paymentService.listPendingPrepaidParcels(
      state.actors.customerB,
    );

    expect(pendingA.parcels.map((parcel) => parcel.trackingId)).toEqual([
      state.parcels.ownA.trackingId,
    ]);
    expect(pendingB.parcels.map((parcel) => parcel.trackingId)).toEqual([
      state.parcels.ownB.trackingId,
    ]);

    await Payment.updateOne(
      { tranId: "PAY-MATRIX-A" },
      { $set: { status: "paid", amount: 75 } },
    );

    const summaryA = await paymentService.getCustomerPaymentSummary(
      state.actors.customerA,
    );
    const summaryB = await paymentService.getCustomerPaymentSummary(
      state.actors.customerB,
    );

    expect(summaryA.paid).toBe(75);
    expect(summaryB.paid).toBe(0);

    expect(
      policy.can(state.actors.customerB, "payment:read", {
        customer: state.actors.customerA._id,
      }),
    ).toBe(false);
    expect(
      policy.can(state.actors.customerA, "payment:read", {
        customer: state.actors.customerA._id,
      }),
    ).toBe(true);
    expect(
      policy.can(state.actors.customerB, "payment:initiate", {
        customer: state.actors.customerA._id,
        paymentStatus: "unpaid",
        status: "booked",
      }),
    ).toBe(false);
    expect(
      policy.can(state.actors.customerB, "payment:initiate", {
        customer: state.actors.customerB._id,
        paymentStatus: "unpaid",
        status: "booked",
      }),
    ).toBe(true);
  });

  it("dashboards are restricted to their role", async () => {
    const adminOverview = await dashboardService.getAdminOverview(
      state.actors.admin,
    );
    const operatorOverview = await operatorService.getOperatorOverview(
      state.actors.operatorA,
    );

    expect(adminOverview.customers).toBe(3);
    expect(adminOverview.operators).toBe(2);
    expect(adminOverview.branches).toBe(2);
    expect(adminOverview.parcels).toBe(2);
    expect(String(operatorOverview.branch._id ?? operatorOverview.branch)).toBe(
      String(state.branches.A._id),
    );

    await expectDenied(
      dashboardService.getAdminOverview(state.actors.customerA),
      403,
    );
    await expectDenied(
      dashboardService.getAdminOverview(state.actors.operatorA),
      403,
    );
    await expectDenied(dashboardService.getAdminOverview(null), 401);
    await expectDenied(
      operatorService.getOperatorOverview(state.actors.admin),
      403,
    );
    await expectDenied(
      operatorService.getOperatorOverview(state.actors.customerA),
      403,
    );
    await expectDenied(operatorService.getOperatorOverview(null), 401);
  });

  it("suspended users are denied on the next request", async () => {
    requestState.token = state.tokens.customerA;

    const before = await currentUser.getCurrentUser();
    expect(before).not.toBeNull();

    await User.updateOne(
      { _id: state.actors.customerA._id },
      { $set: { status: "suspended" } },
    );

    const after = await currentUser.getCurrentUser();
    expect(after).toBeNull();

    const redirectError = await errorOf(currentUser.requireRole("customer"));
    expect(redirectError).toBeInstanceOf(navigation.RedirectError);
    expect(redirectError.url).toBe("/login");

    const result = await actionModules.profile.updateProfileAction(
      {},
      profileForm(),
    );
    expect(isDenied(result)).toBe(true);
  });

  it("public tracking never returns private fields", async () => {
    const view = await trackingService.trackPublicParcel(
      state.parcels.ownA.trackingId,
    );
    const serialized = JSON.stringify(view);

    expect(Object.keys(view).sort()).toEqual([...TOP_LEVEL_KEYS].sort());
    expect(view.origin).not.toBeNull();
    expect(view.destination).not.toBeNull();
    expect(view.currentBranch).not.toBeNull();
    expect(view.events.length).toBeGreaterThan(0);
    expect(Object.keys(view.origin).sort()).toEqual([...BRANCH_KEYS].sort());
    expect(Object.keys(view.destination).sort()).toEqual([...BRANCH_KEYS].sort());
    expect(Object.keys(view.currentBranch).sort()).toEqual([...BRANCH_KEYS].sort());

    for (const event of view.events) {
      expect(Object.keys(event).sort()).toEqual([...EVENT_KEYS].sort());
      expect(Object.keys(event.branch).sort()).toEqual([...BRANCH_KEYS].sort());
    }

    for (const privateValue of [
      state.parcels.ownA.receiver.name,
      state.parcels.ownA.receiver.phone,
      state.parcels.ownA.receiver.address,
      String(state.actors.customerA._id),
      "productAmount",
      "paymentStatus",
    ]) {
      expect(serialized).not.toContain(privateValue);
    }

    const allowedKeys = new Set([
      ...TOP_LEVEL_KEYS,
      ...BRANCH_KEYS,
      ...EVENT_KEYS,
    ]);

    for (const key of collectKeys(view)) {
      expect(allowedKeys.has(key)).toBe(true);
    }
  });
});
