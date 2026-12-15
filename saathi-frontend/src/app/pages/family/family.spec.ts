import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../services/auth';
import { Family } from './family';

describe('Family', () => {
  let component: Family;
  let fixture: ComponentFixture<Family>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Family],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Family);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create family contacts page with location sharing enabled by default and build WhatsApp/SMS links', () => {
    expect(component).toBeTruthy();
    expect(component.shareLocationEnabled).toBe(true);

    const url = component.getWhatsAppUrl({
      userId: 1,
      fullName: 'Sunita Devi',
      relationship: 'Spouse',
      phoneNumber: '9876543210',
      emergencyDetails: '',
      shareLocationEnabled: true,
      lastSharedLocation: 'https://www.google.com/maps?q=28.6139,77.2090'
    });

    expect(url).toContain('https://wa.me/919876543210?text=');
    expect(url).toContain('google.com%2Fmaps');
  });

  it('should stop location sharing and clear saved location link', () => {
    const member = {
      id: 7,
      userId: 1,
      fullName: 'Sunita Devi',
      relationship: 'Spouse',
      phoneNumber: '9876543210',
      emergencyDetails: '',
      shareLocationEnabled: true,
      lastSharedLocation: 'https://www.google.com/maps?q=28.6139,77.2090'
    };
    component.members.set([member]);

    component.stopLocationSharing(member);

    const req = httpMock.expectOne('http://localhost:5013/api/FamilyMembers/7/location');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ shareLocationEnabled: false, lastSharedLocation: '' });

    req.flush({ ...member, shareLocationEnabled: false, lastSharedLocation: '' });

    expect(component.members()[0].shareLocationEnabled).toBe(false);
    expect(component.members()[0].lastSharedLocation).toBe('');
  });

  it('should reject phone numbers that are not 10 digits', () => {
    const auth = TestBed.inject(AuthService);
    auth.currentUser.set({
      id: 1,
      fullName: 'Demo User',
      email: 'demo@saathi.in',
      phoneNumber: '',
      role: 'Family'
    });

    component.fullName = 'Test Contact';
    component.phoneNumber = '12345';
    component.addMember();

    expect(component.errorMessage()).toBe('Phone number must be exactly 10 digits.');
    httpMock.expectNone('http://localhost:5013/api/FamilyMembers');
  });
});
