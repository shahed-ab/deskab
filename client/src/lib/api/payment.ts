export interface SubscriptionStatus {
  plan: "free" | "pro" | "enterprise";
  status: "active" | "canceled" | "past_due" | "incomplete" | "trialing" | "none";
  currentPeriodEnd?: string;
}

export const createCheckoutSessionApi = async (
  accessToken: string,
  plan: "pro" | "enterprise" = "pro",
  billingCycle: "monthly" | "yearly" = "monthly"
): Promise<{ url: string }> => {
  const response = await fetch("/api/payments/create-checkout-session", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ plan, billingCycle }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to create checkout session");
  }

  return response.json();
};

export const createCustomerPortalApi = async (accessToken: string): Promise<{ url: string }> => {
  const response = await fetch("/api/payments/customer-portal", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to create portal session");
  }

  return response.json();
};

export const getSubscriptionStatusApi = async (accessToken: string): Promise<SubscriptionStatus> => {
  const response = await fetch("/api/payments/status", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch subscription status");
  }

  return response.json();
};
