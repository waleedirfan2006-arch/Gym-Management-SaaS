import type { Plan } from "../types";

/**
 * Synthetic mock plans (PKR) derived from docs/PROJECT.md §4.
 * Mock data only — the live app will fetch plans from the FastAPI API.
 */
export const ONE_TIME_MEMBERSHIP_FEE_PKR = 1500;

export const mockPlans: Plan[] = [
  {
    id: "plan-basic",
    name: "Basic",
    breakdown: [{ label: "Gym", amount: 2000 }],
    monthlyTotal: 2000,
    oneTimeMembershipFee: ONE_TIME_MEMBERSHIP_FEE_PKR,
  },
  {
    id: "plan-basic-cardio",
    name: "Basic With Cardio",
    breakdown: [{ label: "Gym and cardio", amount: 3000 }],
    monthlyTotal: 3000,
    oneTimeMembershipFee: ONE_TIME_MEMBERSHIP_FEE_PKR,
  },
  {
    id: "plan-personal-training",
    name: "Personal Training",
    breakdown: [
      { label: "Training", amount: 3000 },
      { label: "Gym and cardio", amount: 3000 },
    ],
    monthlyTotal: 6000,
    oneTimeMembershipFee: ONE_TIME_MEMBERSHIP_FEE_PKR,
  },
  {
    id: "plan-basic-pt",
    name: "Basic With Personal Training",
    breakdown: [
      { label: "Gym", amount: 2000 },
      { label: "Training", amount: 3000 },
    ],
    monthlyTotal: 5000,
    oneTimeMembershipFee: ONE_TIME_MEMBERSHIP_FEE_PKR,
  },
];
