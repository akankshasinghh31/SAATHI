import { Component, OnInit, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';
import { FamilyMemberModel, FamilyMemberService } from '../../services/family-member';

@Component({
  imports: [CommonModule, FormsModule, DatePipe, RouterLink],
  selector: 'app-family',
  styleUrl: './family.css',
  templateUrl: './family.html',
})
export class Family implements OnInit {
  readonly members = signal<FamilyMemberModel[]>([]);
  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly locatingForm = signal(false);
  readonly sharingMemberId = signal<number | null>(null);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  fullName = '';
  relationship = 'Spouse';
  phoneNumber = '';
  emergencyDetails = '';
  shareLocationEnabled = true;
  lastSharedLocation = '';

  readonly relationships = [
    'Spouse',
    'Parent',
    'Child',
    'Sibling',
    'Unit Officer / Buddy',
    'Trusted Neighbour',
    'Other'
  ];

  constructor(
    private familyService: FamilyMemberService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadMembers();
  }

  loadMembers(): void {
    const user = this.authService.getCurrentUser();
    if (!user) {
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.familyService.getFamilyMembers(user.id).subscribe({
      next: (data) => {
        this.members.set(Array.isArray(data) ? data : []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Family members load error:', err);
        this.errorMessage.set(
          'Unable to load family contacts. Please check if the backend is running.'
        );
        this.loading.set(false);
      }
    });
  }

  detectLocationForForm(): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (!navigator.geolocation) {
      this.errorMessage.set('Location is not supported in this browser.');
      return;
    }

    this.locatingForm.set(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        this.lastSharedLocation = `https://www.google.com/maps?q=${lat},${lng}`;
        this.shareLocationEnabled = true;
        this.locatingForm.set(false);
        this.successMessage.set('Your current location is ready to save with this contact.');
      },
      () => {
        this.locatingForm.set(false);
        this.errorMessage.set(
          'Could not get your location. Please allow location permission in your browser.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  stopFormLocation(): void {
    this.shareLocationEnabled = false;
    this.lastSharedLocation = '';
    this.successMessage.set('Location sharing disabled for this new contact.');
  }

  onPhoneInput(value: string): void {
    this.phoneNumber = (value || '').replace(/\D/g, '').slice(0, 10);
  }

  addMember(): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    const user = this.authService.getCurrentUser();
    if (!user) {
      this.errorMessage.set('Please sign in first.');
      return;
    }

    const cleanPhone = this.phoneNumber.trim();
    if (!this.fullName.trim() || !cleanPhone) {
      this.errorMessage.set('Please enter full name and phone number.');
      return;
    }

    if (!/^\d{10}$/.test(cleanPhone)) {
      this.errorMessage.set('Phone number must be exactly 10 digits.');
      return;
    }

    this.submitting.set(true);

    this.familyService
      .addFamilyMember({
        userId: user.id,
        fullName: this.fullName.trim(),
        relationship: this.relationship,
        phoneNumber: cleanPhone,
        emergencyDetails: this.emergencyDetails.trim(),
        shareLocationEnabled: this.shareLocationEnabled,
        lastSharedLocation: this.shareLocationEnabled ? this.lastSharedLocation.trim() : ''
      })
      .subscribe({
        next: () => {
          this.successMessage.set('Trusted family contact saved.');
          this.fullName = '';
          this.phoneNumber = '';
          this.emergencyDetails = '';
          this.relationship = 'Spouse';
          this.shareLocationEnabled = true;
          this.lastSharedLocation = '';
          this.submitting.set(false);
          this.loadMembers();
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.message || 'Unable to save contact.');
          this.submitting.set(false);
        }
      });
  }

  toggleLocationSharing(member: FamilyMemberModel): void {
    if (!member.id) return;
    const nextValue = !member.shareLocationEnabled;
    const nextLocation = nextValue ? member.lastSharedLocation : '';

    this.familyService
      .updateLocationSharing(member.id, nextValue, nextLocation)
      .subscribe({
        next: (updated) => {
          this.members.update((list) =>
            list.map((m) => (m.id === updated.id ? updated : m))
          );
          this.successMessage.set(
            nextValue
              ? `Location sharing turned ON for ${updated.fullName}.`
              : `Stopped sharing your location with ${updated.fullName}.`
          );
        },
        error: () => {
          this.errorMessage.set('Could not update location sharing setting.');
        }
      });
  }

  stopLocationSharing(member: FamilyMemberModel): void {
    if (!member.id) return;
    this.errorMessage.set('');
    this.successMessage.set('');

    this.familyService
      .updateLocationSharing(member.id, false, '')
      .subscribe({
        next: (updated) => {
          this.members.update((list) =>
            list.map((m) => (m.id === updated.id ? updated : m))
          );
          this.successMessage.set(
            `Stopped sharing your location with ${updated.fullName}. Saved location link cleared.`
          );
        },
        error: () => {
          this.errorMessage.set('Could not stop location sharing. Please try again.');
        }
      });
  }

  shareLocationWithMember(member: FamilyMemberModel): void {
    if (!member.id) return;
    this.errorMessage.set('');
    this.successMessage.set('');

    if (!navigator.geolocation) {
      this.errorMessage.set('Location is not supported in this browser.');
      return;
    }

    this.sharingMemberId.set(member.id);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        const mapUrl = `https://www.google.com/maps?q=${lat},${lng}`;

        this.familyService
          .updateLocationSharing(member.id!, true, mapUrl)
          .subscribe({
            next: (updated) => {
              this.members.update((list) =>
                list.map((m) => (m.id === updated.id ? updated : m))
              );
              this.sharingMemberId.set(null);
              this.copyLocationText(updated.fullName, mapUrl);
            },
            error: () => {
              this.sharingMemberId.set(null);
              this.errorMessage.set('Location detected, but failed to save on server.');
            }
          });
      },
      () => {
        this.sharingMemberId.set(null);
        this.errorMessage.set(
          'Location permission denied. Please allow location access in Chrome to share your live location.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  copyLocationText(name: string, mapUrl: string): void {
    const text = `SAATHI Location Share for ${name}: My current location is ${mapUrl}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(
        () => {
          this.successMessage.set(
            `Location updated and link copied for ${name}! You can send it via WhatsApp or SMS below.`
          );
        },
        () => {
          this.successMessage.set(`Location saved for ${name}. Use WhatsApp or SMS below to send.`);
        }
      );
    } else {
      this.successMessage.set(`Location saved for ${name}. Use WhatsApp or SMS below to send.`);
    }
  }

  getWhatsAppUrl(member: FamilyMemberModel): string {
    const digits = (member.phoneNumber || '').replace(/\D/g, '');
    const phone = digits.length === 10 ? `91${digits}` : digits;
    const message = encodeURIComponent(
      `Hi ${member.fullName}, sharing my live location via SAATHI: ${member.lastSharedLocation}`
    );
    return `https://wa.me/${phone}?text=${message}`;
  }

  getSmsUrl(member: FamilyMemberModel): string {
    const body = encodeURIComponent(
      `SAATHI Location Share: My current location is ${member.lastSharedLocation}`
    );
    return `sms:${member.phoneNumber}?body=${body}`;
  }

  removeMember(id?: number): void {
    if (!id) return;
    this.familyService.deleteFamilyMember(id).subscribe({
      next: () => {
        this.successMessage.set('Contact removed.');
        this.loadMembers();
      },
      error: () => {
        this.errorMessage.set('Unable to remove contact.');
      }
    });
  }

  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }
}
