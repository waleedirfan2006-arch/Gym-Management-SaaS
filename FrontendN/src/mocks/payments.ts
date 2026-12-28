import type { Payment } from "../types";

/** Synthetic payment records for UI placeholders only (no real payment data). */
export const mockPayments: Payment[] = [
  {
    id: "PAY-2001",
    memberId: "M-1001",
    memberName: "Sample Member One",
    amount: 2000,
    method: "cash",
    paidAt: "2026-12-01T10:15:00Z",
    status: "approved",
  },
  {
    id: "PAY-2002",
    memberId: "M-1002",
    memberName: "Sample Member Two",
    amount: 3000,
    method: "jazzcash",
    transactionId: "TXN-DEMO-0002",
    paidAt: "2026-12-20T14:40:00Z",
    status: "pending",
  },
  {
    id: "PAY-2003",
    memberId: "M-1003",
    memberName: "Sample Member Three",
    amount: 6000,
    method: "jazzcash",
    transactionId: "TXN-DEMO-0003",
    paidAt: "2026-12-10T09:05:00Z",
    status: "approved",
  },
  {
    id: "PAY-2004",
    memberId: "M-1004",
    memberName: "Sample Member Four",
    amount: 5000,
    method: "jazzcash",
    transactionId: "TXN-DEMO-0004",
    paidAt: "2026-11-18T18:22:00Z",
    status: "rejected",
  },
];
