import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and generate bilingual offline fallback replies', () => {
    expect(component).toBeTruthy();
    component.voiceLanguage = 'en-IN';
    expect(component.getOfflineFallbackReply('emergency 112')).toContain('112');
    component.voiceLanguage = 'hi-IN';
    expect(component.getOfflineFallbackReply('योजना')).toContain('Welfare Schemes');
  });

  it('should show Support Request Management card instead of Submit Request Tracking when Admin logs in', () => {
    component.authService.currentUser.set({
      id: 2,
      fullName: 'Welfare Officer',
      email: 'admin@saathi.in',
      phoneNumber: '',
      role: 'Admin'
    });
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Welcome, Welfare Officer');
    expect(compiled.textContent).not.toContain('(Admin)');
    expect(compiled.textContent).toContain('Support Request Management');
    expect(compiled.textContent).not.toContain('Send a help request');
  });
});
