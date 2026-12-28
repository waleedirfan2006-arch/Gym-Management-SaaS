import { mockPayments } from "../mocks";
import type { Payment, PaymentMethod, RecordCashPaymentPayload } from "../types";
import { isMockAuthEnabled } from "./authService";
import { listMembers } from "./memberService";

export type PaymentErrorCode =
  | "NOT_FOUND"
  | "INVALID_STATE"
  | "INVALID_AMOUNT"
  | "MEMBER_NOT_FOUND"
  | "STORAGE_QUOTA_EXCEEDED"
  | "API_NOT_IMPLEMENTED";

export class PaymentServiceError extends Error {
  readonly code: PaymentErrorCode;

  constructor(message: string, code: PaymentErrorCode) {
    super(message);
    this.name = "PaymentServiceError";
    this.code = code;
  }
}

const PAYMENTS_STORAGE_KEY = "gym_management_mock_payments";
const MOCK_DELAY_MS = 300;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function assertMockMode(): void {
  if (!isMockAuthEnabled()) {
    throw new PaymentServiceError(
      "Real API payment endpoints are not implemented yet. Set VITE_USE_MOCKS=true to use mock data.",
      "API_NOT_IMPLEMENTED"
    );
  }
}

function isValidPayment(value: unknown): value is Payment {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.memberId === "string" &&
    typeof candidate.memberName === "string" &&
    typeof candidate.amount === "number" &&
    (candidate.method === "cash" || candidate.method === "jazzcash") &&
    typeof candidate.paidAt === "string" &&
    (candidate.status === "pending" ||
      candidate.status === "approved" ||
      candidate.status === "rejected")
  );
}

function readStoredPayments(): Payment[] {
  try {
    const raw = window.sessionStorage.getItem(PAYMENTS_STORAGE_KEY);
    if (!raw) {
      const seeded = mockPayments.map((item) => ({ ...item }));
      writeStoredPayments(seeded);
      return seeded;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return mockPayments.map((item) => ({ ...item }));
    }
    return parsed.filter(isValidPayment);
  } catch {
    return mockPayments.map((item) => ({ ...item }));
  }
}

function writeStoredPayments(items: Payment[]): void {
  try {
    window.sessionStorage.setItem(PAYMENTS_STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    if (
      error instanceof DOMException &&
      (error.name === "QuotaExceededError" || error.name === "NS_ERROR_DOM_QUOTA_REACHED")
    ) {
      throw new PaymentServiceError(
        "Browser session storage is full. Please upload a smaller screenshot image and try again.",
        "STORAGE_QUOTA_EXCEEDED"
      );
    }
    throw new PaymentServiceError(
      "Unable to save payment in mock session storage.",
      "STORAGE_QUOTA_EXCEEDED"
    );
  }
}

function generateMockPaymentId(existing: Payment[]): string {
  const maxNumber = existing.reduce((max, item) => {
    const match = /^PAY-(\d+)$/.exec(item.id);
    if (!match) return max;
    const parsed = Number.parseInt(match[1], 10);
    return Number.isNaN(parsed) ? max : Math.max(max, parsed);
  }, 2000);
  return `PAY-${maxNumber + 1}`;
}

export async function listPayments(): Promise<Payment[]> {
  assertMockMode();
  await delay(MOCK_DELAY_MS);
  const items = readStoredPayments();
  return [...items].sort((a, b) => b.paidAt.localeCompare(a.paidAt));
}

export async function approvePayment(paymentId: string): Promise<Payment> {
  assertMockMode();
  await delay(MOCK_DELAY_MS);

  const current = readStoredPayments();
  const index = current.findIndex((item) => item.id === paymentId);
  if (index === -1) {
    throw new PaymentServiceError("Payment record not found.", "NOT_FOUND");
  }

  const target = current[index];
  if (target.status !== "pending" || target.method !== "jazzcash") {
    throw new PaymentServiceError(
      "Only pending JazzCash payments can be approved here.",
      "INVALID_STATE"
    );
  }

  const updated: Payment = {
    ...target,
    status: "approved",
    reviewedAt: new Date().toISOString(),
  };

  const next = [...current];
  next[index] = updated;
  writeStoredPayments(next);
  return updated;
}

export async function markCashReceived(paymentId: string): Promise<Payment> {
  assertMockMode();
  await delay(MOCK_DELAY_MS);

  const current = readStoredPayments();
  const index = current.findIndex((item) => item.id === paymentId);
  if (index === -1) {
    throw new PaymentServiceError("Payment record not found.", "NOT_FOUND");
  }

  const target = current[index];
  if (target.status !== "pending" || target.method !== "cash") {
    throw new PaymentServiceError(
      "Only pending cash payments can be marked as received.",
      "INVALID_STATE"
    );
  }

  const updated: Payment = {
    ...target,
    status: "approved",
    reviewedAt: new Date().toISOString(),
  };

  const next = [...current];
  next[index] = updated;
  writeStoredPayments(next);
  return updated;
}

export async function rejectPayment(
  paymentId: string,
  reason?: string
): Promise<Payment> {
  assertMockMode();
  await delay(MOCK_DELAY_MS);

  const current = readStoredPayments();
  const index = current.findIndex((item) => item.id === paymentId);
  if (index === -1) {
    throw new PaymentServiceError("Payment record not found.", "NOT_FOUND");
  }

  const target = current[index];
  if (target.status !== "pending") {
    throw new PaymentServiceError(
      "Only pending payments can be rejected.",
      "INVALID_STATE"
    );
  }

  const trimmedReason = reason?.trim();
  const updated: Payment = {
    ...target,
    status: "rejected",
    reviewedAt: new Date().toISOString(),
    ...(trimmedReason ? { rejectionReason: trimmedReason } : {}),
  };

  const next = [...current];
  next[index] = updated;
  writeStoredPayments(next);
  return updated;
}

export async function recordCashPayment(
  payload: RecordCashPaymentPayload
): Promise<Payment> {
  assertMockMode();

  if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
    throw new PaymentServiceError(
      "Enter a valid payment amount greater than 0 PKR.",
      "INVALID_AMOUNT"
    );
  }

  // Read-only lookup; does not modify Step 4 member data or statuses
  const members = await listMembers();
  const member = members.find((item) => item.id === payload.memberId);
  if (!member) {
    throw new PaymentServiceError(
      "Selected member was not found.",
      "MEMBER_NOT_FOUND"
    );
  }

  const now = new Date().toISOString();
  const current = readStoredPayments();
  const trimmedNotes = payload.notes?.trim();

  const created: Payment = {
    id: generateMockPaymentId(current),
    memberId: member.id,
    memberName: member.fullName,
    amount: Math.round(payload.amount),
    method: "cash",
    paidAt: now,
    status: "approved",
    reviewedAt: now,
    ...(trimmedNotes ? { notes: trimmedNotes } : {}),
  };

  writeStoredPayments([created, ...current]);
  return created;
}

export interface CreatePendingMemberPaymentInput {
  memberId: string;
  memberName: string;
  amount: number;
  method: PaymentMethod;
  transactionId?: string;
  screenshotUrl?: string;
  notes?: string;
}

/**
 * Shared mock storage helper for member-submitted renewal payments.
 * Creates a pending payment only — does not mutate member data or expiry dates.
 */
export async function createPendingMemberPayment(
  input: CreatePendingMemberPaymentInput
): Promise<Payment> {
  assertMockMode();
  await delay(MOCK_DELAY_MS);

  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new PaymentServiceError(
      "Unable to determine a valid renewal amount for this plan.",
      "INVALID_AMOUNT"
    );
  }

  const current = readStoredPayments();
  const trimmedTransactionId = input.transactionId?.trim();
  const trimmedNotes = input.notes?.trim();

  const created: Payment = {
    id: generateMockPaymentId(current),
    memberId: input.memberId,
    memberName: input.memberName,
    amount: Math.round(input.amount),
    method: input.method,
    ...(trimmedTransactionId ? { transactionId: trimmedTransactionId } : {}),
    ...(input.screenshotUrl ? { screenshotUrl: input.screenshotUrl } : {}),
    paidAt: new Date().toISOString(),
    status: "pending",
    ...(trimmedNotes ? { notes: trimmedNotes } : {}),
  };

  writeStoredPayments([created, ...current]);
  return created;
}
