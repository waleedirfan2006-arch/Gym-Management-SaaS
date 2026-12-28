import { mockMembers, mockPlans } from "../mocks";
import type { CreateMemberPayload, Member, UpdateMemberPayload } from "../types";
import { isMockAuthEnabled } from "./authService";

export type MemberErrorCode = "NOT_FOUND" | "INVALID_PLAN" | "API_NOT_IMPLEMENTED";

export class MemberServiceError extends Error {
  readonly code: MemberErrorCode;

  constructor(message: string, code: MemberErrorCode) {
    super(message);
    this.name = "MemberServiceError";
    this.code = code;
  }
}

const MEMBERS_STORAGE_KEY = "gym_management_mock_members";
const MOCK_DELAY_MS = 300;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function assertMockMode(): void {
  if (!isMockAuthEnabled()) {
    throw new MemberServiceError(
      "Real API member endpoints are not implemented yet. Set VITE_USE_MOCKS=true to use mock data.",
      "API_NOT_IMPLEMENTED"
    );
  }
}

function isValidMember(value: unknown): value is Member {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.fullName === "string" &&
    typeof candidate.phone === "string" &&
    typeof candidate.planId === "string" &&
    typeof candidate.joiningDate === "string" &&
    typeof candidate.expiryDate === "string" &&
    (candidate.paymentStatus === "pending" ||
      candidate.paymentStatus === "approved" ||
      candidate.paymentStatus === "rejected") &&
    (candidate.membershipStatus === "active" || candidate.membershipStatus === "expired")
  );
}

function readStoredMembers(): Member[] {
  try {
    const raw = window.sessionStorage.getItem(MEMBERS_STORAGE_KEY);
    if (!raw) {
      const seeded = mockMembers.map((item) => ({ ...item }));
      writeStoredMembers(seeded);
      return seeded;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return mockMembers.map((item) => ({ ...item }));
    }
    return parsed.filter(isValidMember);
  } catch {
    return mockMembers.map((item) => ({ ...item }));
  }
}

function writeStoredMembers(items: Member[]): void {
  window.sessionStorage.setItem(MEMBERS_STORAGE_KEY, JSON.stringify(items));
}

function generateMockMemberId(existing: Member[]): string {
  const maxNumber = existing.reduce((max, item) => {
    const match = /^M-(\d+)$/.exec(item.id);
    if (!match) return max;
    const parsed = Number.parseInt(match[1], 10);
    return Number.isNaN(parsed) ? max : Math.max(max, parsed);
  }, 1000);
  return `M-${maxNumber + 1}`;
}

function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDefaultExpiryDate(joiningDateIso: string): string {
  const parsed = new Date(`${joiningDateIso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    const fallback = new Date();
    fallback.setMonth(fallback.getMonth() + 1);
    return toIsoDate(fallback);
  }
  parsed.setMonth(parsed.getMonth() + 1);
  return toIsoDate(parsed);
}

export async function listMembers(): Promise<Member[]> {
  assertMockMode();
  await delay(MOCK_DELAY_MS);
  return readStoredMembers().map((item) => ({ ...item }));
}

export async function createMember(payload: CreateMemberPayload): Promise<Member> {
  assertMockMode();
  await delay(MOCK_DELAY_MS);

  const planExists = mockPlans.some((plan) => plan.id === payload.planId);
  if (!planExists) {
    throw new MemberServiceError(
      "Selected membership plan was not found. Please pick a valid plan.",
      "INVALID_PLAN"
    );
  }

  const current = readStoredMembers();
  const trimmedEmail = payload.email?.trim();
  const joiningDate = payload.joiningDate?.trim() || toIsoDate(new Date());

  // Mock backend assigns API-owned fields (expiryDate, paymentStatus, membershipStatus)
  const created: Member = {
    id: generateMockMemberId(current),
    fullName: payload.fullName.trim(),
    phone: payload.phone.trim(),
    ...(trimmedEmail ? { email: trimmedEmail } : {}),
    planId: payload.planId,
    joiningDate,
    expiryDate: getDefaultExpiryDate(joiningDate),
    paymentStatus: "pending",
    membershipStatus: "expired",
  };

  writeStoredMembers([created, ...current]);
  return created;
}

export async function updateMember(
  memberId: string,
  payload: UpdateMemberPayload
): Promise<Member> {
  assertMockMode();
  await delay(MOCK_DELAY_MS);

  const planExists = mockPlans.some((plan) => plan.id === payload.planId);
  if (!planExists) {
    throw new MemberServiceError(
      "Selected membership plan was not found. Please pick a valid plan.",
      "INVALID_PLAN"
    );
  }

  const current = readStoredMembers();
  const index = current.findIndex((item) => item.id === memberId);
  if (index === -1) {
    throw new MemberServiceError("Member not found.", "NOT_FOUND");
  }

  const existing = current[index];
  const trimmedEmail = payload.email?.trim();

  // Only editable profile/plan fields change; dates and statuses remain server-owned
  const updated: Member = {
    ...existing,
    fullName: payload.fullName.trim(),
    phone: payload.phone.trim(),
    planId: payload.planId,
    email: trimmedEmail ? trimmedEmail : undefined,
  };

  const next = [...current];
  next[index] = updated;
  writeStoredMembers(next);
  return updated;
}
