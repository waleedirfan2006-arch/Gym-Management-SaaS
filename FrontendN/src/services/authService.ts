import { MOCK_DEMO_INVITE_TOKEN, mockAuthAccounts } from "../mocks";
import type {
  AuthSession,
  AuthUser,
  LoginCredentials,
  SetPasswordPayload,
} from "../types";

export type AuthErrorCode =
  | "INVALID_CREDENTIALS"
  | "INVALID_TOKEN"
  | "API_NOT_IMPLEMENTED";

export class AuthServiceError extends Error {
  readonly code: AuthErrorCode;

  constructor(message: string, code: AuthErrorCode) {
    super(message);
    this.name = "AuthServiceError";
    this.code = code;
  }
}

const SESSION_STORAGE_KEY = "gym_management_mock_session";
const INVITE_TOKENS_STORAGE_KEY = "gym_management_mock_invite_tokens";
const MOCK_DELAY_MS = 350;

/**
 * Defaults to mock mode unless VITE_USE_MOCKS is explicitly set to "false".
 */
export function isMockAuthEnabled(): boolean {
  return import.meta.env.VITE_USE_MOCKS !== "false";
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function normalizePhone(value: string): string {
  return value.replace(/[\s-]/g, "");
}

function isValidAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.fullName === "string" &&
    typeof candidate.email === "string" &&
    typeof candidate.phone === "string" &&
    (candidate.role === "admin" || candidate.role === "member")
  );
}

function readMockSession(): AuthSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const candidate = parsed as Record<string, unknown>;
    if (!isValidAuthUser(candidate.user)) return null;
    return { user: candidate.user };
  } catch {
    return null;
  }
}

function writeMockSession(session: AuthSession): void {
  window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

function clearMockSession(): void {
  window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
}

function readStoredInviteTokens(): string[] {
  try {
    const raw = window.sessionStorage.getItem(INVITE_TOKENS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string" && item.length > 0);
  } catch {
    return [];
  }
}

export function registerMockInviteToken(token: string): void {
  const trimmed = token.trim();
  if (!trimmed) return;
  const existing = readStoredInviteTokens();
  if (!existing.includes(trimmed)) {
    window.sessionStorage.setItem(
      INVITE_TOKENS_STORAGE_KEY,
      JSON.stringify([...existing, trimmed])
    );
  }
}

function isValidMockInviteToken(token: string): boolean {
  const trimmed = token.trim();
  if (!trimmed) return false;
  if (trimmed === MOCK_DEMO_INVITE_TOKEN) return true;
  return readStoredInviteTokens().includes(trimmed);
}

function assertMockMode(): void {
  if (!isMockAuthEnabled()) {
    throw new AuthServiceError(
      "Real API authentication is not implemented yet. Set VITE_USE_MOCKS=true to use mock authentication.",
      "API_NOT_IMPLEMENTED"
    );
  }
}

export async function login(credentials: LoginCredentials): Promise<AuthSession> {
  assertMockMode();
  await delay(MOCK_DELAY_MS);

  const trimmedIdentifier = credentials.identifier.trim();
  const normalizedIdentifierEmail = trimmedIdentifier.toLowerCase();
  const normalizedIdentifierPhone = normalizePhone(trimmedIdentifier);

  const match = mockAuthAccounts.find((account) => {
    const emailMatches = account.user.email.toLowerCase() === normalizedIdentifierEmail;
    const phoneMatches = normalizePhone(account.user.phone) === normalizedIdentifierPhone;
    return (emailMatches || phoneMatches) && account.demoPassword === credentials.password;
  });

  if (!match) {
    throw new AuthServiceError(
      "Invalid email/phone or password. Please check your credentials and try again.",
      "INVALID_CREDENTIALS"
    );
  }

  const session: AuthSession = { user: match.user };
  writeMockSession(session);
  return session;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  if (!isMockAuthEnabled()) {
    return null;
  }
  const session = readMockSession();
  return session ? session.user : null;
}

export async function logout(): Promise<void> {
  clearMockSession();
}

export async function setPassword(payload: SetPasswordPayload): Promise<void> {
  assertMockMode();
  await delay(MOCK_DELAY_MS);

  if (!isValidMockInviteToken(payload.token)) {
    throw new AuthServiceError(
      "This invite link is invalid or has expired. Ask the gym admin to copy a new invite link.",
      "INVALID_TOKEN"
    );
  }
}
