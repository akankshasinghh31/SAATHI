import { Component, OnInit, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SupportRequest, SupportRequestModel } from '../../services/support-request';
import { AuthService } from '../../services/auth';

@Component({
  imports: [CommonModule, FormsModule, DatePipe, RouterLink],
  selector: 'app-request-tracking',
  styleUrl: './request-tracking.css',
  templateUrl: './request-tracking.html',
})
export class RequestTracking implements OnInit {
  readonly requests = signal<SupportRequestModel[]>([]);
  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  requestTitle = '';
  description = '';
  requestCategory = 'Medical Assistance';
  priority = 'Normal';

  readonly categories = [
    'Medical Assistance',
    'Education Support',
    'Financial Assistance',
    'Family Emergency',
    'Welfare Support',
    'Other'
  ];

  readonly priorities = ['Normal', 'High', 'Urgent'];

  constructor(
    private supportService: SupportRequest,
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (this.authService.isAdmin()) {
      this.router.navigateByUrl('/admin');
      return;
    }
    this.loadRequests();
  }

  loadRequests(): void {
    const user = this.authService.getCurrentUser();
    if (!user) {
      this.requests.set([]);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.supportService.getRequests(user.id).subscribe({
      next: (data) => {
        this.requests.set(Array.isArray(data) ? data : []);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Request loading error:', error);
        this.errorMessage.set(
          'Unable to load support requests. Please verify the SAATHI backend is running on port 5013.'
        );
        this.loading.set(false);
      }
    });
  }

  submitRequest(): void {
    this.successMessage.set('');
    this.errorMessage.set('');

    const user = this.authService.getCurrentUser();
    if (!user) {
      this.errorMessage.set('Please log in before submitting a support request.');
      return;
    }

    if (!this.requestTitle.trim() || !this.description.trim()) {
      this.errorMessage.set('Please enter both request title and description.');
      return;
    }

    const request: SupportRequestModel = {
      userId: user.id,
      requestTitle: this.requestTitle.trim(),
      description: this.description.trim(),
      requestCategory: this.requestCategory,
      priority: this.priority
    };

    this.submitting.set(true);

    this.supportService.createRequest(request).subscribe({
      next: () => {
        this.successMessage.set('Your support request has been submitted successfully.');
        this.requestTitle = '';
        this.description = '';
        this.requestCategory = 'Medical Assistance';
        this.priority = 'Normal';
        this.submitting.set(false);
        this.loadRequests();
      },
      error: (error) => {
        console.error('Request submission error:', error);
        this.errorMessage.set(
          error?.error?.message || 'Unable to submit your request. Please try again.'
        );
        this.submitting.set(false);
      }
    });
  }

  cancelRequest(id?: number): void {
    if (!id) return;
    this.supportService.deleteRequest(id).subscribe({
      next: () => {
        this.successMessage.set(`Request #${id} cancelled.`);
        this.loadRequests();
      },
      error: () => {
        this.errorMessage.set('Unable to cancel the request. Please try again.');
      }
    });
  }

  getStatusClass(status?: string): string {
    return (status || 'Pending').toLowerCase().replace(/\s+/g, '-');
  }

  goToDashboard(): void {
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
    } else {
      this.router.navigate(['/']);
    }
  }
}
