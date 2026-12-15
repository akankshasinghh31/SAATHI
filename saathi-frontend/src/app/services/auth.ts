import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

export interface SaathiUser {
  id: number;
  fullName: string;
  email: string;
  phoneNumber: string;
  role: 'Family' | 'Admin' | string;
}

export interface AuthResponse {
  token: string;
  user: SaathiUser;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = `${API_BASE_URL}/Auth`;
  private readonly tokenKey = 'saathiToken';
  private readonly userKey = 'saathiCurrentUser';

  readonly currentUser = signal<SaathiUser | null>(this.readStoredUser());

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, { email, password }).pipe(
      tap((res) => this.persistSession(res))
    );
  }

  register(
    fullName: string,
    email: string,
    password: string,
    phoneNumber = '',
    role: 'Family' | 'Admin' = 'Family',
    officerCode = ''
  ): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/register`, {
        fullName,
        email,
        password,
        phoneNumber,
        role,
        officerCode
      })
      .pipe(tap((res) => this.persistSession(res)));
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    this.currentUser.set(null);
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  getCurrentUser(): SaathiUser | null {
    return this.currentUser();
  }

  isLoggedIn(): boolean {
    return !!this.currentUser() && !!this.getToken();
  }

  isAdmin(): boolean {
    return this.currentUser()?.role?.toLowerCase() === 'admin';
  }

  private persistSession(res: AuthResponse): void {
    const cleanUser: SaathiUser = {
      ...res.user,
      fullName: res.user.fullName.replace(/\s*\(Admin\)\s*/gi, '').trim()
    };
    localStorage.setItem(this.tokenKey, res.token);
    localStorage.setItem(this.userKey, JSON.stringify(cleanUser));
    this.currentUser.set(cleanUser);
  }

  private readStoredUser(): SaathiUser | null {
    try {
      const raw = localStorage.getItem(this.userKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.id !== 'number') return null;
      if (typeof parsed.fullName === 'string') {
        parsed.fullName = parsed.fullName.replace(/\s*\(Admin\)\s*/gi, '').trim();
      }
      return parsed;
    } catch {
      return null;
    }
  }
}
