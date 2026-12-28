import type {
  AuthUser,
  Member,
  MemberMembershipSummary,
  Payment,
  SubmitRenewalPaymentPayload,
} from "../types";
import { isMockAuthEnabled } from "./authService";
import { listMembers } from "./memberService";
import {
  PaymentServiceError,
  createPendingMemberPayment,
  listPayments,
} from "./paymentService";
import { listPlans } from "./registrationService";

export type MemberPortalErrorCode =
  | "FORBIDDEN"
  | "MEMBER_NOT_FOUND"
  | "PLAN_NOT_FOUND"
  | "INVALID_SUBMISSION"
  | "STORAGE_QUOTA_EXCEEDED"
  | "API_NOT_IMPLEMENTED";

export class MemberPortalError extends Error {
  readonly code: MemberPortalErrorCode;

  constructor(message: string, code: MemberPortalErrorCode) {
    super(message);
    this.name = "MemberPortalError";
    this.code = code;
  }
}

const EXPIRING_SOON_DAYS_THRESHOLD = 7;
const MS_PER_DAY = 86_400_000;

function assertMockMode(): void {
  if (!isMockAuthEnabled()) {
    throw new MemberPortalError(
      "Real API member endpoints are not implemented yet. Set VITE_USE_MOCKS=true to use mock data.",
      "API_NOT_IMPLEMENTED"
    );
  }
}

function normalizePhone(value: string): string {
  return value.replace(/[\s-]/g, "");
}

function computeDaysRemaining(expiryDateIso: string): number {
  const expiry = new Date(`${expiryDateIso}T00:00:00`);
  if (Number.isNaN(expiry.getTime())) return 0;

  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.ceil((expiry.getTime() - todayMidnight.getTime()) / MS_PER_DAY);
}

async function resolveLoggedInMember(user: AuthUser): Promise<Member> {
  if (user.role !== "member") {
    throw new MemberPortalError(
      "Only member accounts can access member portal data.",
      "FORBIDDEN"
    );
  }

  const members = await listMembers();
  const match = user.memberId
    ? members.find((item) => item.id === user.memberId)
    : members.find((item) => normalizePhone(item.phone) === normalizePhone(user.phone));

  if (!match) {
    throw new MemberPortalError(
      "We could not find a membership record linked to your account.",
      "MEMBER_NOT_FOUND"
    );
  }

  return match;
}

export async function getMyMembership(
  user: AuthUser
): Promise<MemberMembershipSummary> {
  assertMockMode();

  const [member, plans] = await Promise.all([resolveLoggedInMember(user), listPlans()]);
  const plan = plans.find((item) => item.id === member.planId);
  if (!plan) {
    throw new MemberPortalError(
      "Your current membership plan could not be loaded.",
      "PLAN_NOT_FOUND"
    );
  }

  const daysRemaining = computeDaysRemaining(member.expiryDate);
  const isExpiringSoon =
    member.membershipStatus === "active" &&
    daysRemaining >= 0 &&
    daysRemaining <= EXPIRING_SOON_DAYS_THRESHOLD;

  return {
    member,
    planName: plan.name,
    monthlyAmount: plan.monthlyTotal,
    daysRemaining,
    isExpiringSoon,
  };
}

export async function getMyPayments(user: AuthUser): Promise<Payment[]> {
  assertMockMode();

  const member = await resolveLoggedInMember(user);
  const allPayments = await listPayments();
  // Strictly scoped to the logged-in member only
  return allPayments.filter((payment) => payment.memberId === member.id);
}

export async function submitRenewalPayment(
  user: AuthUser,
  payload: SubmitRenewalPaymentPayload
): Promise<Payment> {
  assertMockMode();

  if (payload.method === "jazzcash") {
    if (!payload.transactionId?.trim()) {
      throw new MemberPortalError(
        "Enter your JazzCash transaction ID.",
        "INVALID_SUBMISSION"
      );
    }
    if (!payload.screenshotUrl?.trim()) {
      throw new MemberPortalError(
        "Upload your JazzCash payment screenshot.",
        "INVALID_SUBMISSION"
      );
    }
  }

  const summary = await getMyMembership(user);

  try {
    // Creates a pending payment only; never mutates membershipStatus or expiryDate
    return await createPendingMemberPayment({
      memberId: summary.member.id,
      memberName: summary.member.fullName,
      amount: summary.monthlyAmount,
      method: payload.method,
      transactionId: payload.method === "jazzcash" ? payload.transactionId : undefined,
      screenshotUrl: payload.method === "jazzcash" ? payload.screenshotUrl : undefined,
      notes: payload.notes,
    });
  } catch (error) {
    if (error instanceof PaymentServiceError && error.code === "STORAGE_QUOTA_EXCEEDED") {
      throw new MemberPortalError(error.message, "STORAGE_QUOTA_EXCEEDED");
    }
    throw error;
  }
}
