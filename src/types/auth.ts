export interface PublicUser {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface LoginRecordItem {
  id: number;
  loggedInAt: string;
  deviceSummary: string;
}

export interface AuthSessionPayload {
  user: PublicUser;
  loginAt: string;
  totalLogins: number;
  recentLogins: LoginRecordItem[];
}

export type ProfilePayload = AuthSessionPayload;

export interface FieldValidationErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export interface ApiErrorPayload {
  error: string;
  fieldErrors?: FieldValidationErrors;
}
