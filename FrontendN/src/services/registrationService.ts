import { mockPlans, mockRegistrations } from "../mocks";
import type { Plan, RegistrationRequest, RegistrationSubmission } from "../types";
import { isMockAuthEnabled, registerMockInviteToken } from "./authService";
export type RegistrationErrorCode =
  | "NOT_FOUND"
  | "INVALID_STATE"
  | "INVALID_PLAN"
  | "API_NOT_IMPLEMENTED"
  | "API_ERROR";
export class RegistrationServiceError extends Error {
  readonly code: RegistrationErrorCode;

  constructor(message: string, code: RegistrationErrorCode) {
    super(message);
    this.name = "RegistrationServiceError";
    this.code = code;
  }
}

const REGISTRATIONS_STORAGE_KEY = "gym_management_mock_registrations";
const MOCK_DELAY_MS = 300;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function assertMockMode(): void {
  if (!isMockAuthEnabled()) {
    throw new RegistrationServiceError(
      "Real API registration endpoints are not implemented yet. Set VITE_USE_MOCKS=true to use mock data.",
      "API_NOT_IMPLEMENTED"
    );
  }
}

function isValidRegistrationRequest(value: unknown): value is RegistrationRequest {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.fullName === "string" &&
    typeof candidate.phone === "string" &&
    typeof candidate.planId === "string" &&
    typeof candidate.submittedAt === "string" &&
    (candidate.status === "pending" ||
      candidate.status === "approved" ||
      candidate.status === "rejected")
  );
}

function readStoredRegistrations(): RegistrationRequest[] {
  try {
    const raw = window.sessionStorage.getItem(REGISTRATIONS_STORAGE_KEY);
    if (!raw) {
      const seeded = mockRegistrations.map((item) => ({ ...item }));
      writeStoredRegistrations(seeded);
      return seeded;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return mockRegistrations.map((item) => ({ ...item }));
    }
    return parsed.filter(isValidRegistrationRequest);
  } catch {
    return mockRegistrations.map((item) => ({ ...item }));
  }
}

function writeStoredRegistrations(items: RegistrationRequest[]): void {
  window.sessionStorage.setItem(REGISTRATIONS_STORAGE_KEY, JSON.stringify(items));
}

function generateMockRegistrationId(existing: RegistrationRequest[]): string {
  const maxNumber = existing.reduce((max, item) => {
    const match = /^REG-(\d+)$/.exec(item.id);
    if (!match) return max;
    const parsed = Number.parseInt(match[1], 10);
    return Number.isNaN(parsed) ? max : Math.max(max, parsed);
  }, 3000);
  return `REG-${maxNumber + 1}`;
}

function generateMockInviteToken(registrationId: string): string {
  const randomSuffix =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `invite-${registrationId.toLowerCase()}-${randomSuffix}`;
}

export async function listPlans(): Promise<Plan[]> {
  try {
    const response = await fetch("http://127.0.0.1:8000/plans");

    if (!response.ok) {
      throw new Error(`Backend returned status ${response.status}`);
    }

    const data = await response.json();

    return data.map((item: {
      id: number;
      name: string;
      joining_fee: number;
      monthly_gym_fee: number;
      monthly_personal_training_fee: number;
    }) => {
      const gymFee = Number(item.monthly_gym_fee);
      const trainingFee = Number(item.monthly_personal_training_fee);

      const breakdown = [
        {
          label: gymFee === 3000 ? "Gym and cardio" : "Gym",
          amount: gymFee,
        },
      ];

      if (trainingFee > 0) {
        breakdown.push({
          label: "Training",
          amount: trainingFee,
        });
      }

      return {
        id: String(item.id),
        name: item.name,
        breakdown,
        monthlyTotal: gymFee + trainingFee,
        oneTimeMembershipFee: Number(item.joining_fee),
      };
    });
  } catch {
    throw new RegistrationServiceError(
      "Unable to connect to the backend. Make sure the FastAPI server is running.",
      "API_ERROR"
    );
  }
}

export async function listRegistrations(): Promise<RegistrationRequest[]> {
  assertMockMode();
  await delay(MOCK_DELAY_MS);
  const items = readStoredRegistrations();
  return [...items].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

export async function submitRegistration(
  payload: RegistrationSubmission
): Promise<RegistrationRequest> {
  assertMockMode();
  await delay(MOCK_DELAY_MS);

  const planExists = mockPlans.some((plan) => plan.id === payload.planId);
  if (!planExists) {
    throw new RegistrationServiceError(
      "Selected membership plan was not found. Please pick a valid plan.",
      "INVALID_PLAN"
    );
  }

  const current = readStoredRegistrations();
  const trimmedEmail = payload.email?.trim();

  const created: RegistrationRequest = {
    id: generateMockRegistrationId(current),
    fullName: payload.fullName.trim(),
    phone: payload.phone.trim(),
    ...(trimmedEmail ? { email: trimmedEmail } : {}),
    planId: payload.planId,
    submittedAt: new Date().toISOString(),
    status: "pending",
  };

  writeStoredRegistrations([created, ...current]);
  return created;
}

export async function approveRegistration(
  registrationId: string
): Promise<RegistrationRequest> {
  assertMockMode();
  await delay(MOCK_DELAY_MS);

  const current = readStoredRegistrations();
  const index = current.findIndex((item) => item.id === registrationId);
  if (index === -1) {
    throw new RegistrationServiceError("Registration request not found.", "NOT_FOUND");
  }

  const target = current[index];
  if (target.status !== "pending") {
    throw new RegistrationServiceError(
      "Only pending registration requests can be approved.",
      "INVALID_STATE"
    );
  }

  const inviteToken = generateMockInviteToken(target.id);
  const inviteLink = `/set-password?token=${encodeURIComponent(inviteToken)}`;
  registerMockInviteToken(inviteToken);

  const updated: RegistrationRequest = {
    ...target,
    status: "approved",
    reviewedAt: new Date().toISOString(),
    inviteToken,
    inviteLink,
  };

  const next = [...current];
  next[index] = updated;
  writeStoredRegistrations(next);
  return updated;
}

export async function rejectRegistration(
  registrationId: string,
  reason?: string
): Promise<RegistrationRequest> {
  assertMockMode();
  await delay(MOCK_DELAY_MS);

  const current = readStoredRegistrations();
  const index = current.findIndex((item) => item.id === registrationId);
  if (index === -1) {
    throw new RegistrationServiceError("Registration request not found.", "NOT_FOUND");
  }

  const target = current[index];
  if (target.status !== "pending") {
    throw new RegistrationServiceError(
      "Only pending registration requests can be rejected.",
      "INVALID_STATE"
    );
  }

  const trimmedReason = reason?.trim();
  const updated: RegistrationRequest = {
    ...target,
    status: "rejected",
    reviewedAt: new Date().toISOString(),
    ...(trimmedReason ? { rejectionReason: trimmedReason } : {}),
  };

  const next = [...current];
  next[index] = updated;
  writeStoredRegistrations(next);
  return updated;
}
