export type UserRole = 'borrower' | 'librarian';

export interface User {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  registrationDate: string;
  isActive: boolean;
}

export interface AuthCredentials {
  email: string;
  password: string;
  role: UserRole;
}

export interface SignupPayload {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}
