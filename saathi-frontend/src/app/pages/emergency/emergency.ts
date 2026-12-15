import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { EmergencyContact, EmergencyContactModel } from '../../services/emergency-contact';
import { FamilyMemberModel, FamilyMemberService } from '../../services/family-member';
import { AuthService } from '../../services/auth';

@Component({
  imports: [CommonModule, RouterLink],
  selector: 'app-emergency',
  styleUrl: './emergency.css',
  templateUrl: './emergency.html',
})
export class Emergency implements OnInit {
  readonly contacts = signal<EmergencyContactModel[]>([]);
  readonly familyContacts = signal<FamilyMemberModel[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly selectedType = signal('All');

  readonly contactTypes = computed(() => {
    const types = new Set(
      this.contacts()
        .map((c) => c.contactType?.trim())
        .filter((t): t is string => !!t)
    );
    return ['All', ...Array.from(types)];
  });

  readonly filteredContacts = computed(() => {
    const type = this.selectedType();
    if (type === 'All') return this.contacts();
    return this.contacts().filter(
      (c) => c.contactType?.toLowerCase() === type.toLowerCase()
    );
  });

  constructor(
    private emergencyService: EmergencyContact,
    private familyService: FamilyMemberService,
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadContacts();
    this.loadFamilyContacts();
  }

  loadContacts(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.emergencyService.getContacts().subscribe({
      next: (data) => {
        this.contacts.set(Array.isArray(data) ? data : []);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Emergency contacts error:', error);
        this.errorMessage.set(
          'Unable to load emergency contacts. Please verify the SAATHI backend is running on port 5013.'
        );
        this.loading.set(false);
      }
    });
  }

  private loadFamilyContacts(): void {
    const user = this.authService.getCurrentUser();
    if (!user) return;

    this.familyService.getFamilyMembers(user.id).subscribe({
      next: (members) => {
        this.familyContacts.set(Array.isArray(members) ? members : []);
      },
      error: () => {
        // Non-blocking: public helplines remain accessible even if family list fails
      }
    });
  }

  stopFamilyLocation(member: FamilyMemberModel): void {
    if (!member.id) return;

    this.familyService.updateLocationSharing(member.id, false, '').subscribe({
      next: (updated) => {
        this.familyContacts.update((list) =>
          list.map((m) => (m.id === updated.id ? updated : m))
        );
      },
      error: () => {
        this.errorMessage.set('Could not stop location sharing. Please try again.');
      }
    });
  }

  goToDashboard(): void {
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
    } else {
      this.router.navigate(['/']);
    }
  }
}
