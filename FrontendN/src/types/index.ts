
/**
 * Shared types for the GymFlow application.
 * These types are aligned with the current frontend and FastAPI backend contract.
 */

export type Role = "admin" | "member";

export type MembershipStatus = "active" | "expired";

export type PaymentStatus = "pending" | "approved" | "rejected";

export type PaymentMethod = "cash" | "jazzcash";

export type RegistrationStatus = "pending" | "approved" | "rejected";

export interface PlanBreakdownItem {
  label: string;
  amount: number; // PKR
}

export interface Plan {
  id: string;
  name: string;
  breakdown: PlanBreakdownItem[];
  monthlyTotal: number; // PKR
  oneTimeMembershipFee: number; // PKR
}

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

export interface RecordCashPaymentPayload {
  memberId: string;
  amount: number; // PKR
  notes?: string;
}

export interface MemberMembershipSummary {
  member: Member;
  planName: string;
  monthlyAmount: number; // PKR
  daysRemaining: number;
  isExpiringSoon: boolean;
}

export interface SubmitRenewalPaymentPayload {
  method: PaymentMethod;
  transactionId?: string;
  screenshotUrl?: string;
  notes?: string;
}

export interface RegistrationRequest {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  planId: string;
  paymentMethod: PaymentMethod;
  paymentScreenshotUrl?: string;
  submittedAt: string; // ISO date-time
  status: RegistrationStatus;
  reviewedAt?: string; // ISO date-time
  rejectionReason?: string;
  inviteToken?: string;
  inviteLink?: string;
}

export interface RegistrationSubmission {
  fullName: string;
  phone: string;
  email?: string;
  planId: string;
  paymentMethod: PaymentMethod;
  paymentScreenshot?: File;
}

export interface CreateMemberPayload {
  fullName: string;
  phone: string;
  email?: string;
  planId: string;
  joiningDate?: string; // ISO date (YYYY-MM-DD)
}

export interface UpdateMemberPayload {
  fullName: string;
  phone: string;
  email?: string;
  planId: string;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: Role;
  memberId?: string;
}

export interface AuthSession {
  user: AuthUser;
}

export interface LoginCredentials {
  identifier: string; // email or phone
  password: string;
}

export interface SetPasswordPayload {
  token: string;
  password: string;
}
