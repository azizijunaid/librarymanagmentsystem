import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { User, UserRole, AuthCredentials, SignupPayload } from '../models/user.model';

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly code: 'INVALID_CREDENTIALS' | 'EMAIL_EXISTS' | 'PASSWORD_MISMATCH'
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

const SESSION_KEY = 'lms_session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private mockUsers: User[] = [
    {
      id: 'u1',
      fullName: 'Alice Reader',
      email: 'borrower@lib.com',
      passwordHash: 'password123',
      role: 'borrower',
      registrationDate: '2024-01-01',
      isActive: true,
    },
    {
      id: 'u2',
      fullName: 'Bob Librarian',
      email: 'librarian@lib.com',
      passwordHash: 'admin123',
      role: 'librarian',
      registrationDate: '2024-01-01',
      isActive: true,
    },
  ];

  private currentUserSubject = new BehaviorSubject<User | null>(this.loadSession());
  currentUser$: Observable<User | null> = this.currentUserSubject.asObservable();
  isLoggedIn$: Observable<boolean> = this.currentUser$.pipe(map(u => u !== null));

  private loadSession(): User | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.getValue();
  }

  async login(credentials: AuthCredentials): Promise<User> {
    const user = this.mockUsers.find(
      u =>
        u.email === credentials.email &&
        u.passwordHash === credentials.password &&
        u.role === credentials.role &&
        u.isActive
    );
    if (!user) {
      throw new AuthError('Invalid email, password, or role.', 'INVALID_CREDENTIALS');
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    this.currentUserSubject.next(user);
    return user;
  }

  async signup(payload: SignupPayload): Promise<User> {
    if (payload.password !== payload.confirmPassword) {
      throw new AuthError('Passwords do not match.', 'PASSWORD_MISMATCH');
    }
    if (this.mockUsers.some(u => u.email === payload.email)) {
      throw new AuthError('An account with this email already exists.', 'EMAIL_EXISTS');
    }
    const newUser: User = {
      id: `u${Date.now()}`,
      fullName: payload.fullName,
      email: payload.email,
      passwordHash: payload.password,
      role: 'borrower',
      registrationDate: new Date().toISOString().split('T')[0],
      isActive: true,
    };
    this.mockUsers.push(newUser);
    return newUser;
  }

  logout(): void {
    localStorage.removeItem(SESSION_KEY);
    this.currentUserSubject.next(null);
  }
}
