const API_BASE = "/api";

export interface UserPreferences {
  showCitations: boolean;
  answerLength: "short" | "balanced" | "detailed";
  saveHistory: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  jobTitle: string;
  department: string;
  timezone: string;
  preferences: UserPreferences;
  createdAt: string;
  updatedAt: string;
}

export const getUserProfileApi = async (accessToken: string): Promise<UserProfile> => {
  const res = await fetch(`${API_BASE}/users/me`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to load user profile");
  }

  const data = await res.json();
  return data.user;
};

export const updateUserProfileApi = async (
  accessToken: string,
  payload: {
    name?: string;
    jobTitle?: string;
    department?: string;
    timezone?: string;
  }
): Promise<UserProfile> => {
  const res = await fetch(`${API_BASE}/users/me`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to update profile");
  }

  const data = await res.json();
  return data.user;
};

export const uploadAvatarApi = async (
  accessToken: string,
  file: File
): Promise<{ avatarUrl: string; user: UserProfile }> => {
  const formData = new FormData();
  formData.append("avatar", file);

  const res = await fetch(`${API_BASE}/users/me/avatar`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: formData,
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to upload avatar");
  }

  return res.json();
};

export const changePasswordApi = async (
  accessToken: string,
  payload: {
    currentPassword: string;
    newPassword: string;
  }
): Promise<{ message: string }> => {
  const res = await fetch(`${API_BASE}/users/me/password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to change password");
  }

  return res.json();
};

export const updatePreferencesApi = async (
  accessToken: string,
  preferences: Partial<UserPreferences>
): Promise<{ preferences: UserPreferences; user: UserProfile }> => {
  const res = await fetch(`${API_BASE}/users/me/preferences`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(preferences),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to update preferences");
  }

  return res.json();
};

export const deleteAllDocumentsApi = async (
  accessToken: string
): Promise<{ message: string; deletedCount: number }> => {
  const res = await fetch(`${API_BASE}/users/me/documents`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to delete documents");
  }

  return res.json();
};

export const deleteAccountApi = async (
  accessToken: string,
  email: string
): Promise<{ message: string }> => {
  const res = await fetch(`${API_BASE}/users/me`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ email }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to delete account");
  }

  return res.json();
};
