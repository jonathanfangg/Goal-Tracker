export const MIN_PASSWORD_LENGTH = 8;

type ValidationSuccess<TFields> = {
  fields: TFields;
  ok: true;
};

type ValidationFailure = {
  error: string;
  ok: false;
};

type ValidationResult<TFields> = ValidationSuccess<TFields> | ValidationFailure;

type LoginFields = {
  email: string;
  password: string;
};

type SignUpFields = LoginFields & {
  displayName: string;
};

function readField(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" ? value.trim() : "";
}

function normalizeEmail(email: string) {
  return email.toLowerCase();
}

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function parseLoginFormData(
  formData: FormData
): ValidationResult<LoginFields> {
  const email = normalizeEmail(readField(formData, "email"));
  const password = readField(formData, "password");

  if (!validateEmail(email)) {
    return {
      error: "Enter a valid email address.",
      ok: false
    };
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
      ok: false
    };
  }

  return {
    fields: {
      email,
      password
    },
    ok: true
  };
}

export function parseSignUpFormData(
  formData: FormData
): ValidationResult<SignUpFields> {
  const displayName = readField(formData, "displayName");

  if (!displayName) {
    return {
      error: "Enter your display name.",
      ok: false
    };
  }

  const loginResult = parseLoginFormData(formData);

  if (!loginResult.ok) {
    return loginResult;
  }

  return {
    fields: {
      ...loginResult.fields,
      displayName
    },
    ok: true
  };
}
