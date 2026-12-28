import type { Payment } from "../types";

/**
 * Generates an offline synthetic SVG receipt preview as a data URI.
 * Mock data only — no external URLs or real screenshots.
 */
function createMockReceiptSvg(
  paymentId: string,
  transactionId: string,
  amountPkr: number,
  dateLabel: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300" viewBox="0 0 480 300">
  <rect width="480" height="300" rx="16" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
  <rect x="0" y="0" width="480" height="64" rx="16" fill="#4f46e5"/>
  <rect x="0" y="48" width="480" height="16" fill="#4f46e5"/>
  <text x="28" y="39" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#ffffff">JazzCash Demo Receipt</text>
  <text x="452" y="38" text-anchor="end" font-family="Arial, sans-serif" font-size="12" fill="#e0e7ff">SYNTHETIC MOCK</text>
  <text x="28" y="106" font-family="Arial, sans-serif" font-size="13" fill="#64748b">Payment Reference</text>
  <text x="452" y="106" text-anchor="end" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#0f172a">${paymentId}</text>
  <line x1="28" y1="124" x2="452" y2="124" stroke="#e2e8f0" stroke-width="1"/>
  <text x="28" y="156" font-family="Arial, sans-serif" font-size="13" fill="#64748b">Transaction ID</text>
  <text x="452" y="156" text-anchor="end" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#0f172a">${transactionId}</text>
  <line x1="28" y1="174" x2="452" y2="174" stroke="#e2e8f0" stroke-width="1"/>
  <text x="28" y="206" font-family="Arial, sans-serif" font-size="13" fill="#64748b">Amount</text>
  <text x="452" y="206" text-anchor="end" font-family="Arial, sans-serif" font-size="18" font-weight="bold" fill="#4338ca">PKR ${amountPkr.toLocaleString()}</text>
  <line x1="28" y1="224" x2="452" y2="224" stroke="#e2e8f0" stroke-width="1"/>
  <text x="28" y="256" font-family="Arial, sans-serif" font-size="13" fill="#64748b">Date</text>
  <text x="452" y="256" text-anchor="end" font-family="Arial, sans-serif" font-size="13" fill="#334155">${dateLabel}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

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
    reviewedAt: "2026-12-01T10:15:00Z",
    notes: "Received at front desk.",
  },
  {
    id: "PAY-2002",
    memberId: "M-1002",
    memberName: "Sample Member Two",
    amount: 3000,
    method: "jazzcash",
    transactionId: "TXN-DEMO-0002",
    screenshotUrl: createMockReceiptSvg("PAY-2002", "TXN-DEMO-0002", 3000, "2026-12-20"),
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
    screenshotUrl: createMockReceiptSvg("PAY-2003", "TXN-DEMO-0003", 6000, "2026-12-10"),
    paidAt: "2026-12-10T09:05:00Z",
    status: "approved",
    reviewedAt: "2026-12-10T11:30:00Z",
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
    reviewedAt: "2026-11-19T09:00:00Z",
    rejectionReason: "Screenshot missing; please resubmit with clear receipt.",
  },
  {
    id: "PAY-2005",
    memberId: "M-1001",
    memberName: "Sample Member One",
    amount: 2000,
    method: "cash",
    paidAt: "2026-12-28T09:00:00Z",
    status: "pending",
    notes: "Member selected cash payment; awaiting front-desk confirmation.",
  },
];
