import type { AuthUser } from "../types";

export interface MockAuthAccount {
  user: AuthUser;
  demoPassword: string;
}

/**
 * Synthetic demo accounts for MVP Step 2 mock authentication only.
 * Not real credentials — live auth will be handled by the FastAPI backend.
 */
export const mockAuthAccounts: MockAuthAccount[] = [
  {
    user: {
      id: "U-ADMIN-001",
      fullName: "Demo Admin",
      email: "admin@gym.example",
      phone: "+92-300-1111111",
      role: "admin",
    },
    demoPassword: "Password123!",
  },
  {
    user: {
      id: "U-MEMBER-001",
      fullName: "Sample Member One",
      email: "member@gym.example",
      phone: "+92-300-0000001",
      role: "member",
      memberId: "M-1001",
    },
    demoPassword: "Password123!",
  },
];

/** Synthetic invite token for previewing /set-password?token=... */
export const MOCK_DEMO_INVITE_TOKEN = "demo-invite-token-2026";
