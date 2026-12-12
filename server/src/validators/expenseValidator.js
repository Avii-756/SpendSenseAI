const ALLOWED_FIELDS = new Set([
  "amount",
  "type",
  "category",
  "description",
  "date",
  "paymentMethod",
]);

function validationError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function validateExpense(body, { partial = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw validationError("Request body must be a JSON object.");
  }

  const unknownFields = Object.keys(body).filter(
    (field) => !ALLOWED_FIELDS.has(field)
  );

  if (unknownFields.length > 0) {
    throw validationError(
      `Unexpected field(s): ${unknownFields.join(", ")}.`
    );
  }

  if (!partial) {
    const requiredFields = ["amount", "type", "category", "date"];
    const missingFields = requiredFields.filter(
      (field) => body[field] === undefined
    );

    if (missingFields.length > 0) {
      throw validationError(
        `Missing required field(s): ${missingFields.join(", ")}.`
      );
    }
  } else if (Object.keys(body).length === 0) {
    throw validationError("Provide at least one field to update.");
  }

  if (body.amount !== undefined) {
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw validationError("Amount must be a number greater than 0.");
    }
    body.amount = amount;
  }

  if (body.type !== undefined && !["expense", "income"].includes(body.type)) {
    throw validationError('Type must be either "expense" or "income".');
  }

  if (body.category !== undefined) {
    if (typeof body.category !== "string" || !body.category.trim()) {
      throw validationError("Category must be a non-empty string.");
    }
    body.category = body.category.trim();
  }

  for (const field of ["description", "paymentMethod"]) {
    if (
      body[field] !== undefined &&
      body[field] !== null &&
      typeof body[field] !== "string"
    ) {
      throw validationError(`${field} must be a string.`);
    }

    if (typeof body[field] === "string") {
      body[field] = body[field].trim();
    }
  }

  if (body.date !== undefined) {
    if (typeof body.date !== "string" || Number.isNaN(Date.parse(body.date))) {
      throw validationError("Date must be a valid date string.");
    }
  }

  return body;
}

export { validateExpense };
