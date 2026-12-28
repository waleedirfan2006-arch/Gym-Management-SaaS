import type { Member } from "../types";

/** Synthetic member records for UI placeholders only (no real member data). */
export const mockMembers: Member[] = [
  {
    id: "M-1001",
    fullName: "Sample Member One",
    phone: "+92-300-0000001",
    email: "member1@example.com",
    planId: "plan-basic",
    joiningDate: "2026-10-01",
    expiryDate: "2027-01-01",
    paymentStatus: "approved",
    membershipStatus: "active",
  },
  {
    id: "M-1002",
    fullName: "Sample Member Two",
    phone: "+92-300-0000002",
    email: "member2@example.com",
    planId: "plan-basic-cardio",
    joiningDate: "2026-09-15",
    expiryDate: "2026-12-15",
    paymentStatus: "pending",
    membershipStatus: "expired",
  },
  {
    id: "M-1003",
    fullName: "Sample Member Three",
    phone: "+92-300-0000003",
    planId: "plan-personal-training",
    joiningDate: "2026-11-10",
    expiryDate: "2027-01-10",
    paymentStatus: "approved",
    membershipStatus: "active",
  },
  {
    id: "M-1004",
    fullName: "Sample Member Four",
    phone: "+92-300-0000004",
    email: "member4@example.com",
    planId: "plan-basic-pt",
    joiningDate: "2026-08-20",
    expiryDate: "2026-11-20",
    paymentStatus: "rejected",
    membershipStatus: "expired",
  },
];
