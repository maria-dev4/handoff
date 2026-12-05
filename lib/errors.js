export class AppError extends Error {
  constructor(message, status = 400, code = "bad_request") {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
  }
}

export function unauthorized(message = "You need to sign in to continue.") {
  return new AppError(message, 401, "unauthorized");
}

export function forbidden(message = "You do not have permission to do that.") {
  return new AppError(message, 403, "forbidden");
}

export function notFound(message = "Not found.") {
  return new AppError(message, 404, "not_found");
}

export function conflict(
  message = "That action conflicts with the current state.",
) {
  return new AppError(message, 409, "conflict");
}

export function invalid(
  message = "Please check the information and try again.",
) {
  return new AppError(message, 422, "invalid");
}

export function isDuplicateKey(error) {
  return error?.code === 11000;
}
