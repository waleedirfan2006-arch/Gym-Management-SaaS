import type {
  CreateMemberPayload,
  Member,
  UpdateMemberPayload,
} from "../types";

export type MemberErrorCode =
  | "NOT_FOUND"
  | "INVALID_PLAN"
  | "API_ERROR";

export class MemberServiceError extends Error {
  readonly code: MemberErrorCode;

  constructor(message: string, code: MemberErrorCode) {
    super(message);
    this.name = "MemberServiceError";
    this.code = code;
  }
}

const API_URL = "http://127.0.0.1:8000";

interface ApiMember {
  id: number;
  full_name: string;
  phone_number: string;
  email: string | null;
  plan_id: number;
  joining_date: string;
  expiry_date: string;
  payment_status: string;
  membership_status: string;
}

function mapMember(item: ApiMember): Member {
  return {
    id: String(item.id),
    fullName: item.full_name,
    phone: item.phone_number,
    email: item.email || undefined,
    planId: String(item.plan_id),
    joiningDate: item.joining_date,
    expiryDate: item.expiry_date,
    paymentStatus: item.payment_status.toLowerCase() as Member["paymentStatus"],
    membershipStatus: item.membership_status.toLowerCase() as Member["membershipStatus"],
  };
}

async function handleResponse(response: Response): Promise<ApiMember> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));

    throw new MemberServiceError(
      error.detail || "Something went wrong with the Members API.",
      response.status === 404 ? "NOT_FOUND" :
      response.status === 400 ? "INVALID_PLAN" : "API_ERROR"
    );
  }

  return response.json();
}

export async function listMembers(): Promise<Member[]> {
  const response = await fetch(`${API_URL}/members`);

  if (!response.ok) {
    throw new MemberServiceError(
      "Unable to load members.",
      "API_ERROR"
    );
  }

  const data: ApiMember[] = await response.json();

  return data.map(mapMember);
}

export async function createMember(
  payload: CreateMemberPayload
): Promise<Member> {
  const response = await fetch(`${API_URL}/members`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      full_name: payload.fullName,
      phone_number: payload.phone,
      email: payload.email || null,
      plan_id: Number(payload.planId),
      joining_date: payload.joiningDate || null,
    }),
  });

  const data = await handleResponse(response);

  return mapMember(data);
}

export async function updateMember(
  memberId: string,
  payload: UpdateMemberPayload
): Promise<Member> {
  const response = await fetch(`${API_URL}/members/${memberId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      full_name: payload.fullName,
      phone_number: payload.phone,
      email: payload.email || null,
    }),
  });

  const data = await handleResponse(response);

  return mapMember(data);
}