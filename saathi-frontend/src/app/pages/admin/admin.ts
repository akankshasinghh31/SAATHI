import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';
import { SupportRequest, SupportRequestModel } from '../../services/support-request';

@Component({
  imports: [CommonModule, FormsModule, DatePipe],
  selector: 'app-admin',
  styleUrl: './admin.css',
  templateUrl: './admin.html',
})
export class Admin implements OnInit {
  readonly requests = signal<SupportRequestModel[]>([]);
  readonly loading = signal(true);
  readonly statusFilter = signal('All');
  readonly searchText = signal('');
  readonly message = signal('');
  readonly errorMessage = signal('');

  readonly statusDrafts: Record<number, string> = {};
  readonly notesDrafts: Record<number, string> = {};

  readonly statuses = ['Pending', 'In Progress', 'Resolved', 'Rejected'];
  readonly filterTabs = ['All', 'Pending', 'In Progress', 'Resolved', 'Rejected'];

  readonly stats = computed(() => {
    const all = this.requests();
    return {
      total: all.length,
      pending: all.filter((r) => r.status === 'Pending').length,
      inProgress: all.filter((r) => r.status === 'In Progress').length,
      resolved: all.filter((r) => r.status === 'Resolved').length
    };
  });

  readonly filteredRequests = computed(() => {
    const status = this.statusFilter();
    const query = this.searchText().trim().toLowerCase();

    return this.requests().filter((req) => {
      const matchesStatus =
        status === 'All' || (req.status || 'Pending').toLowerCase() === status.toLowerCase();
      if (!matchesStatus) return false;
      if (!query) return true;

      return [req.requestTitle, req.description, req.requestCategory, req.priority]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  });

  constructor(
    private supportService: SupportRequest,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadAllRequests();
  }

  loadAllRequests(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.supportService.getRequests().subscribe({
      next: (data) => {
        const list = Array.isArray(data) ? data : [];
        this.requests.set(list);
        for (const item of list) {
          if (item.id) {
            this.statusDrafts[item.id] = item.status || 'Pending';
            this.notesDrafts[item.id] = item.adminNotes || '';
          }
        }
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Admin load error:', err);
        this.errorMessage.set('Unable to load support requests from backend.');
        this.loading.set(false);
      }
    });
  }

  saveUpdate(req: SupportRequestModel): void {
    if (!req.id) return;
    this.message.set('');
    this.errorMessage.set('');

    const nextStatus = this.statusDrafts[req.id] || 'Pending';
    const nextNotes = this.notesDrafts[req.id] || '';

    this.supportService.updateStatus(req.id, nextStatus, nextNotes).subscribe({
      next: (updated) => {
        this.requests.update((items) =>
          items.map((item) => (item.id === updated.id ? updated : item))
        );
        this.message.set(`Request #SAATHI-${req.id} updated to "${updated.status}".`);
      },
      error: (err) => {
        this.errorMessage.set(err?.error?.message || 'Unable to update request status.');
      }
    });
  }

  getStatusClass(status?: string): string {
    return (status || 'Pending').toLowerCase().replace(/\s+/g, '-');
  }

  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
