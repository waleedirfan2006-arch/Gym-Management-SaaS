/**
 * Proposed shared types matching docs/PROJECT.md §6.
 * Subject to confirmation with the backend (FastAPI) contract.
 */

/** (proposed) */
export type Role = "admin" | "member";

/** (proposed) */
export type MembershipStatus = "active" | "expired";

/** (proposed) */
export type PaymentStatus = "pending" | "approved" | "rejected";

/** (proposed) */
export type PaymentMethod = "cash" | "jazzcash";

/** (proposed) */
export type RegistrationStatus = "pending" | "approved" | "rejected";

/** (proposed) */
export interface PlanBreakdownItem {
  label: string;
  amount: number; // PKR
}

/** (proposed) */
export interface Plan {
  id: string;
  name: string;
  breakdown: PlanBreakdownItem[];
  monthlyTotal: number; // PKR
  oneTimeMembershipFee: number; // PKR
}

/** (proposed) */
export interface Member {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  planId: string;
  joiningDate: string; // ISO date
  expiryDate: string; // ISO date
  paymentStatus: PaymentStatus;
  membershipStatus: MembershipStatus;
}

/** (proposed) */
export interface Payment {
  id: string;
  memberId: string;
  memberName: string;
  amount: number; // PKR
  method: PaymentMethod;
  transactionId?: string;
  screenshotUrl?: string;
  paidAt: string; // ISO date-time
  status: PaymentStatus;
  reviewedAt?: string; // ISO date-time
  rejectionReason?: string;
  notes?: string;
}

/** (proposed) */
export interface RecordCashPaymentPayload {
  memberId: string;
  amount: number; // PKR
  notes?: string;
}

/** (proposed) */
export interface MemberMembershipSummary {
  member: Member;
  planName: string;
  monthlyAmount: number; // PKR
  daysRemaining: number;
  isExpiringSoon: boolean;
}

/** (proposed) */
export interface SubmitRenewalPaymentPayload {
  method: PaymentMethod;
  transactionId?: string;
  screenshotUrl?: string;
  notes?: string;
}

/** (proposed) */
export interface RegistrationRequest {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  planId: string;
  submittedAt: string; // ISO date-time
  status: RegistrationStatus;
  reviewedAt?: string; // ISO date-time
  rejectionReason?: string;
  inviteToken?: string;
  inviteLink?: string;
}

/** (proposed) */
export interface RegistrationSubmission {
  fullName: string;
  phone: string;
  email?: string;
  planId: string;
}

/** (proposed) */
export interface CreateMemberPayload {
  fullName: string;
  phone: string;
  email?: string;
  planId: string;
  joiningDate?: string; // ISO date (YYYY-MM-DD), optional
}

/** (proposed) */
export interface UpdateMemberPayload {
  fullName: string;
  phone: string;
  email?: string;
  planId: string;
}

/** (proposed) */
export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: Role;
  memberId?: string;
}

/** (proposed) */
export interface AuthSession {
  user: AuthUser;
}

/** (proposed) */
export interface LoginCredentials {
  identifier: string; // email or phone
  password: string;
}

/** (proposed) */
export interface SetPasswordPayload {
  token: string;
  password: string;
}

