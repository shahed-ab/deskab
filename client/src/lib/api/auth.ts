export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  jobTitle: string;
  department: string;
  timezone: string;
  preferences: {
    showCitations: boolean;
    answerLength: "short" | "balanced" | "detailed";
    saveHistory: boolean;
  };
}

export interface AuthResponse {
  accessToken: string;
  user: UserProfile;
}

export const registerApi = async (data: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> => {
  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Registration failed");
  }
  return json;
};

export const loginApi = async (data: {
  email: string;
  password: string;
  remember?: boolean;
}): Promise<AuthResponse> => {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Login failed");
  }
  return json;
};

export const refreshApi = async (): Promise<AuthResponse> => {
  const res = await fetch("/api/auth/refresh", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Failed to refresh token");
  }
  return json;
};

export const logoutApi = async (): Promise<void> => {
  await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "include",
  });
};

export const getMeApi = async (accessToken: string): Promise<{ user: UserProfile }> => {
  const res = await fetch("/api/auth/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    credentials: "include",
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || "Failed to fetch user");
  }
  return json;
};
