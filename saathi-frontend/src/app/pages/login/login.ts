import { Component, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  readonly isRegisterMode = signal(false);
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly suggestCreateAccount = signal(false);

  name = '';
  phoneNumber = '';
  email = '';
  password = '';
  confirmPassword = '';
  selectedRole: 'Family' | 'Admin' = 'Family';
  officerCode = '';

  private readonly emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  setMode(registerMode: boolean): void {
    this.isRegisterMode.set(registerMode);
    this.name = '';
    this.phoneNumber = '';
    this.email = '';
    this.password = '';
    this.confirmPassword = '';
    this.selectedRole = 'Family';
    this.officerCode = '';
    this.showPassword.set(false);
    this.showConfirmPassword.set(false);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.suggestCreateAccount.set(false);
  }

  switchToRegisterWithEmail(): void {
    this.isRegisterMode.set(true);
    this.confirmPassword = this.password;
    this.errorMessage.set('');
    this.successMessage.set('Enter your name below to create your SAATHI account.');
    this.suggestCreateAccount.set(false);
  }

  switchMode(): void {
    this.setMode(!this.isRegisterMode());
  }

  login(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    this.suggestCreateAccount.set(false);

    const cleanEmail = this.email.trim().toLowerCase();
    if (!cleanEmail || !this.password) {
      this.errorMessage.set('Please enter email and password.');
      return;
    }

    if (!this.emailPattern.test(cleanEmail)) {
      this.errorMessage.set('Please enter a valid email address.');
      return;
    }

    this.submitting.set(true);

    this.authService.login(cleanEmail, this.password).subscribe({
      next: (res) => {
        this.submitting.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        if (returnUrl) {
          this.router.navigateByUrl(returnUrl);
          return;
        }
        if (res.user.role?.toLowerCase() === 'admin') {
          this.router.navigate(['/admin']);
        } else {
          this.router.navigate(['/dashboard']);
        }
      },
      error: (err) => {
        this.submitting.set(false);
        if (err?.status === 0) {
          this.errorMessage.set(
            'Unable to reach SAATHI backend (http://localhost:5013). Please start saathi-backend first.'
          );
          return;
        }

        if (err?.status === 404 || err?.error?.code === 'USER_NOT_FOUND') {
          this.suggestCreateAccount.set(true);
          this.errorMessage.set(
            err?.error?.message || 'No account found for this email. Please create an account first.'
          );
          return;
        }

        this.errorMessage.set(
          err?.error?.message || 'Incorrect email or password. Please try again.'
        );
      }
    });
  }

  register(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    this.suggestCreateAccount.set(false);

    const cleanName = this.name.trim();
    const cleanEmail = this.email.trim().toLowerCase();
    const cleanPhone = this.phoneNumber.trim();

    if (!cleanName || !cleanEmail || !this.password || !this.confirmPassword) {
      this.errorMessage.set('Please fill in all required fields.');
      return;
    }

    if (!this.emailPattern.test(cleanEmail)) {
      this.errorMessage.set('Please enter a valid email address.');
      return;
    }

    if (this.password.length < 8) {
      this.errorMessage.set('Password must contain at least 8 characters.');
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }

    if (this.selectedRole === 'Admin' && !this.officerCode.trim()) {
      this.errorMessage.set('Please enter the Officer Verification Code.');
      return;
    }

    this.submitting.set(true);

    this.authService
      .register(cleanName, cleanEmail, this.password, cleanPhone, this.selectedRole, this.officerCode)
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          this.successMessage.set('Account created successfully! Redirecting...');
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          if (returnUrl) {
            this.router.navigateByUrl(returnUrl);
            return;
          }
          if (res.user.role?.toLowerCase() === 'admin') {
            this.router.navigate(['/admin']);
          } else {
            this.router.navigate(['/dashboard']);
          }
        },
        error: (err) => {
          this.submitting.set(false);
          if (err?.status === 0) {
            this.errorMessage.set(
              'Unable to reach SAATHI backend (http://localhost:5013). Please start saathi-backend first.'
            );
            return;
          }
          this.errorMessage.set(
            err?.error?.message || 'Unable to create account. Please try again.'
          );
        }
      });
  }
}
