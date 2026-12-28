import { CanonicalRole } from '@/types/auth';
import { errorMessage } from './api-error-message';

function apiUrl(path: string) {
  const base = process.env.NEXT_PUBLIC_API_URL ??
    `http://${typeof window === 'undefined' ? '127.0.0.1' : window.location.hostname}:4000/api/v1`;
  return `${base.replace(/\/$/, '')}${path}`;
}

export interface ApiUser {
  id: string;
  companyId: string;
  employeeId: string | null;
  email: string;
  mobile: string | null;
  name: string;
  role: CanonicalRole;
  designation: string | null;
  department: string | null;
  branch: string | null;
  territory: string | null;
  reportingManagerId: string | null;
  profileImageUrl: string | null;
  active: boolean;
  lastLoginAt: string | null;
  mustChangePassword: boolean;
  permissions?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ApiLoginResponse {
  accessToken?: string;
  tokenType?: 'Bearer';
  expiresIn?: number;
  user?: ApiUser;
  mfaRequired?: boolean;
  setupRequired?: boolean;
  challengeToken?: string;
  recoveryCodes?: string[];
}

export interface ApiUserPage {
  data: ApiUser[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiRole {
  id: CanonicalRole;
  key: CanonicalRole;
  name: string;
}

export interface ApiAuditEntry {
  id: string;
  actorId: string | null;
  action: string;
  module: string;
  entityType: string;
  entityId: string | null;
  oldValues: unknown;
  newValues: unknown;
  requestId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

export interface ApiSession {
  id: string;
  createdAt: string;
  expiresAt: string;
  userAgent: string | null;
  ipAddress: string | null;
  mfaVerified: boolean;
  current: boolean;
}

export interface ApiPage<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

let accessToken: string | null = null;
let refreshInFlight: Promise<string | null> | null = null;

function csrfHeaders() {
  return { 'X-CSRF-Protection': '1' };
}

async function responseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { message: text };
  }
}

class ApiClient {
  private async refreshAccess(): Promise<string | null> {
    if (refreshInFlight) return refreshInFlight;
    refreshInFlight = (async () => {
      const response = await fetch(apiUrl('/auth/refresh'), {
        method: 'POST',
        credentials: 'include',
        headers: { ...csrfHeaders() },
      });
      const body = await responseBody(response);
      if (response.status === 401) {
        accessToken = null;
        return null;
      }
      if (!response.ok) throw new ApiError(errorMessage(body, response.status), response.status);
      const result = body as ApiLoginResponse;
      if (!result.accessToken) throw new ApiError('Refresh response did not include an access token.', response.status);
      accessToken = result.accessToken;
      return accessToken;
    })();
    try {
      return await refreshInFlight;
    } finally {
      refreshInFlight = null;
    }
  }

  async request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
    const headers = new Headers(init.headers);
    if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
    const response = await fetch(apiUrl(path), {
      ...init,
      headers,
      credentials: 'include',
    });
    if (response.status === 401 && retry && accessToken && path !== '/auth/refresh') {
      const refreshed = await this.refreshAccess();
      if (refreshed) return this.request<T>(path, init, false);
    }
    const body = await responseBody(response);
    if (!response.ok) throw new ApiError(errorMessage(body, response.status), response.status);
    return body as T;
  }

  async login(email: string, password: string, rememberMe: boolean) {
    accessToken = null;
    const result = await this.request<ApiLoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, rememberMe }),
    }, false);
    if (result.accessToken) accessToken = result.accessToken;
    return result;
  }

  developmentAccounts() {
    return this.request<Array<{ role: CanonicalRole; email: string }>>('/auth/development-accounts', {}, false);
  }

  async restoreSession() {
    if (!(await this.refreshAccess())) return null;
    return this.me();
  }

  me() {
    return this.request<ApiUser>('/auth/me');
  }

  setupMfa(challengeToken?: string) {
    return this.request<{ secret: string; provisioningUri: string }>('/auth/mfa/setup', {
      method: 'POST',
      body: JSON.stringify({ ...(challengeToken ? { challengeToken } : {}) }),
    });
  }

  async enableMfa(challengeToken: string, code: string) {
    const result = await this.request<ApiLoginResponse & { recoveryCodes?: string[] }>('/auth/mfa/enable', {
      method: 'POST',
      body: JSON.stringify({ challengeToken, code }),
    }, false);
    if (result.accessToken) accessToken = result.accessToken;
    return result;
  }

  async verifyMfa(challengeToken: string, code: string) {
    const result = await this.request<ApiLoginResponse>('/auth/mfa/verify', {
      method: 'POST',
      body: JSON.stringify({ challengeToken, code }),
    }, false);
    if (result.accessToken) accessToken = result.accessToken;
    return result;
  }

  async recoverMfa(challengeToken: string, recoveryCode: string) {
    const result = await this.request<ApiLoginResponse>('/auth/mfa/recovery', {
      method: 'POST',
      body: JSON.stringify({ challengeToken, recoveryCode }),
    }, false);
    if (result.accessToken) accessToken = result.accessToken;
    return result;
  }

  async logout() {
    try {
      await this.request<void>('/auth/logout', {
        method: 'POST',
        headers: csrfHeaders(),
      }, false);
    } finally {
      accessToken = null;
    }
  }

  logoutAll() {
    return this.request<void>('/auth/logout-all', {
      method: 'POST',
      headers: csrfHeaders(),
    });
  }

  forgotPassword(email: string) {
    return this.request<{ message: string; developmentResetToken?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }, false);
  }

  resetPassword(token: string, newPassword: string) {
    return this.request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    }, false);
  }

  changePassword(currentPassword: string, newPassword: string) {
    return this.request<{ message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }

  passwordPolicy() {
    return this.request<{ minLength: number; requireComplexity: boolean }>('/auth/password-policy');
  }

  clearAccessToken() {
    accessToken = null;
  }

  listUsers(page = 1, search = '') {
    const query = new URLSearchParams({ page: String(page), limit: '50' });
    if (search.trim()) query.set('search', search.trim());
    return this.request<ApiUserPage>(`/users?${query.toString()}`);
  }

  createUser(input: {
    email: string;
    name: string;
    role: CanonicalRole;
    mobile?: string;
    employeeId?: string;
    designation?: string;
    department?: string;
    branch?: string;
    territory?: string;
  }) {
    return this.request<{ user: ApiUser; initialPassword: string }>('/users', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  setUserActive(id: string, active: boolean) {
    return this.request<ApiUser>(`/users/${encodeURIComponent(id)}/${active ? 'activate' : 'deactivate'}`, {
      method: 'PATCH',
    });
  }

  changeUserRole(id: string, role: CanonicalRole) {
    return this.request<ApiUser>(`/users/${encodeURIComponent(id)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  }

  resetUserPassword(id: string) {
    return this.request<{ temporaryPassword: string; mustChangePassword: boolean }>(
      `/users/${encodeURIComponent(id)}/reset-password`,
      { method: 'POST' }
    );
  }

  revokeUserSessions(id: string) {
    return this.request<{ revoked: boolean }>(`/users/${encodeURIComponent(id)}/revoke-sessions`, {
      method: 'POST',
    });
  }

  listSessions() {
    return this.request<ApiSession[]>('/auth/sessions');
  }

  revokeSession(id: string) {
    return this.request<{ revoked: boolean }>(`/auth/sessions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  listRoles() {
    return this.request<ApiRole[]>('/roles');
  }

  rolePermissions(role: CanonicalRole) {
    return this.request<Array<{ id: string; resource: string; action: string }>>(
      `/roles/${encodeURIComponent(role)}/permissions`
    );
  }

  listPermissions() {
    return this.request<Array<{ id: string; resource: string; action: string }>>('/permissions');
  }

  updateRolePermissions(role: CanonicalRole, permissionIds: string[]) {
    return this.request<Array<{ id: string; resource: string; action: string }>>(
      `/roles/${encodeURIComponent(role)}/permissions`,
      { method: 'PATCH', body: JSON.stringify({ permissionIds }) }
    );
  }

  listAuditLogs(page = 1) {
    return this.request<ApiPage<ApiAuditEntry>>(`/audit-logs?page=${page}&limit=50`);
  }
}

export const apiClient = new ApiClient();
