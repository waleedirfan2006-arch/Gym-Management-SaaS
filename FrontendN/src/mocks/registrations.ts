import type { RegistrationRequest } from "../types";
import { MOCK_DEMO_INVITE_TOKEN } from "./auth";

/** Synthetic QR registration requests for UI placeholders only. */
export const mockRegistrations: RegistrationRequest[] = [
  {
    id: "REG-3001",
    fullName: "Applicant One",
    phone: "+92-301-0000001",
    email: "applicant1@example.com",
    planId: "plan-basic",
    submittedAt: "2026-12-27T11:00:00Z",
    status: "pending",
  },
  {
    id: "REG-3002",
    fullName: "Applicant Two",
    phone: "+92-301-0000002",
    planId: "plan-basic-cardio",
    submittedAt: "2026-12-28T08:30:00Z",
    status: "pending",
  },
  {
    id: "REG-3003",
    fullName: "Applicant Three",
    phone: "+92-301-0000003",
    email: "applicant3@example.com",
    planId: "plan-personal-training",
    submittedAt: "2026-12-25T16:15:00Z",
    status: "approved",
    reviewedAt: "2026-12-25T18:00:00Z",
    inviteToken: MOCK_DEMO_INVITE_TOKEN,
    inviteLink: `/set-password?token=${MOCK_DEMO_INVITE_TOKEN}`,
  },
];
