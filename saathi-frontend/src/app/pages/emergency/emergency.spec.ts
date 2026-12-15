import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Emergency } from './emergency';

describe('Emergency', () => {
  let component: Emergency;
  let fixture: ComponentFixture<Emergency>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Emergency],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Emergency);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should render backend emergency contactNumber correctly', () => {
    const req = httpMock.expectOne('http://localhost:5013/api/EmergencyContacts');
    req.flush([
      {
        id: 1,
        contactName: 'Women Helpline',
        contactNumber: '181',
        contactType: 'Women Safety',
        description: '24x7 helpline',
        availableHours: '24x7'
      }
    ]);
    fixture.detectChanges();

    expect(component.loading()).toBe(false);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Women Helpline');
    expect(compiled.textContent).toContain('181');
  });
});
