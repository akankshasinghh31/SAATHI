import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and not expose hardcoded demo credentials in template', () => {
    expect(component).toBeTruthy();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).not.toContain('Saathi@123');
    expect(compiled.textContent).not.toContain('Admin@123');
  });

  it('should validate invalid email format before calling API', () => {
    component.email = 'invalid-email';
    component.password = 'Saathi@123';
    component.login();
    expect(component.errorMessage()).toContain('valid email');
  });

  it('should require officer verification code when registering as Admin', () => {
    component.setMode(true);
    component.selectedRole = 'Admin';
    component.name = 'Officer Test';
    component.email = 'officer@gmail.com';
    component.password = 'StrongPass@1';
    component.confirmPassword = 'StrongPass@1';
    component.officerCode = '';
    component.register();
    expect(component.errorMessage()).toContain('Officer Verification Code');
  });
});
