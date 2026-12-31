
import type {
  Plan,
  RegistrationRequest,
  RegistrationSubmission,
} from "../types";

export type RegistrationErrorCode =
  | "NOT_FOUND"
  | "INVALID_STATE"
  | "INVALID_PLAN"
  | "API_NOT_IMPLEMENTED"
  | "API_ERROR";

export class RegistrationServiceError extends Error {
  readonly code: RegistrationErrorCode;

  constructor(message: string, code: RegistrationErrorCode) {
    super(message);
    this.name = "RegistrationServiceError";
    this.code = code;
  }
}

const API_URL = "http://127.0.0.1:8000";

interface BackendRegistration {
  id: number;
  full_name: string;
  phone: string;
  email?: string | null;
  plan_id: number;
  payment_method: "cash" | "jazzcash";
  payment_screenshot_url?: string | null;
  status: "pending" | "approved" | "rejected";
  submitted_at: string;
  reviewed_at?: string | null;
  rejection_reason?: string | null;
}

interface BackendPlan {
  id: number;
  name: string;
  joining_fee: number;
  monthly_gym_fee: number;
  monthly_personal_training_fee: number;
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  try {
    const isFormData = options.body instanceof FormData;

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        ...(isFormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const message =
        typeof data?.detail === "string"
          ? data.detail
          : `Backend request failed (${response.status}).`;

      let code: RegistrationErrorCode = "API_ERROR";

      if (response.status === 404) {
        code = "NOT_FOUND";
      }

      if (response.status === 400) {
        code = message.toLowerCase().includes("pending")
          ? "INVALID_STATE"
          : "INVALID_PLAN";
      }

      throw new RegistrationServiceError(message, code);
    }

    return data as T;
  } catch (error) {
    if (error instanceof RegistrationServiceError) {
      throw error;
    }

    throw new RegistrationServiceError(
      "Unable to connect to the backend. Make sure the FastAPI server is running.",
      "API_ERROR"
    );
  }
}

function mapRegistration(
  item: BackendRegistration
): RegistrationRequest {
  return {
    id: String(item.id),
    fullName: item.full_name,
    phone: item.phone,
    ...(item.email ? { email: item.email } : {}),
    planId: String(item.plan_id),
    paymentMethod: item.payment_method,
    ...(item.payment_screenshot_url
      ? { paymentScreenshotUrl: item.payment_screenshot_url }
      : {}),
    submittedAt: item.submitted_at,
    status: item.status,
    ...(item.reviewed_at
      ? { reviewedAt: item.reviewed_at }
      : {}),
    ...(item.rejection_reason
      ? { rejectionReason: item.rejection_reason }
      : {}),
  };
}

export async function listPlans(): Promise<Plan[]> {
  const data = await apiRequest<BackendPlan[]>("/plans");

  return data.map((item) => {
    const gymFee = Number(item.monthly_gym_fee);
    const trainingFee = Number(
      item.monthly_personal_training_fee
    );

    const breakdown = [
      {
        label: gymFee === 3000 ? "Gym and cardio" : "Gym",
        amount: gymFee,
      },
    ];

    if (trainingFee > 0) {
      breakdown.push({
        label: "Training",
        amount: trainingFee,
      });
    }

    return {
      id: String(item.id),
      name: item.name,
      breakdown,
      monthlyTotal: gymFee + trainingFee,
      oneTimeMembershipFee: Number(item.joining_fee),
    };
  });
}

export async function listRegistrations(): Promise<
  RegistrationRequest[]
> {
  const data = await apiRequest<BackendRegistration[]>(
    "/registrations"
  );

  return data.map(mapRegistration);
}

export async function submitRegistration(
  payload: RegistrationSubmission
): Promise<RegistrationRequest> {
  const plans = await listPlans();

  const planExists = plans.some(
    (plan) => plan.id === String(payload.planId)
  );

  if (!planExists) {
    throw new RegistrationServiceError(
      "Selected membership plan was not found. Please pick a valid plan.",
      "INVALID_PLAN"
    );
  }

  if (
    payload.paymentMethod === "jazzcash" &&
    !payload.paymentScreenshot
  ) {
    throw new RegistrationServiceError(
      "Please upload your JazzCash payment screenshot.",
      "API_ERROR"
    );
  }

  // First, create the registration.
  const data = await apiRequest<BackendRegistration>(
    "/registrations",
    {
      method: "POST",
      body: JSON.stringify({
        full_name: payload.fullName.trim(),
        phone: payload.phone.trim(),
        email: payload.email?.trim() || null,
        plan_id: Number(payload.planId),
        payment_method: payload.paymentMethod,
      }),
    }
  );

  // For JazzCash, upload the screenshot separately.
  if (
    payload.paymentMethod === "jazzcash" &&
    payload.paymentScreenshot
  ) {
    const formData = new FormData();

    formData.append("file", payload.paymentScreenshot);

    const uploadedData = await apiRequest<BackendRegistration>(
      `/registrations/${data.id}/payment-screenshot`,
      {
        method: "POST",
        body: formData,
      }
    );

    return mapRegistration(uploadedData);
  }

  return mapRegistration(data);
}

export async function approveRegistration(
  registrationId: string
): Promise<RegistrationRequest> {
  const data = await apiRequest<BackendRegistration>(
    `/registrations/${encodeURIComponent(registrationId)}/approve`,
    {
      method: "POST",
    }
  );

  return mapRegistration(data);
}

export async function rejectRegistration(
  registrationId: string,
  reason?: string
): Promise<RegistrationRequest> {
  const data = await apiRequest<BackendRegistration>(
    `/registrations/${encodeURIComponent(registrationId)}/reject`,
    {
      method: "POST",
      body: JSON.stringify({
        reason: reason?.trim() || null,
      }),
    }
  );

  return mapRegistration(data);
}
