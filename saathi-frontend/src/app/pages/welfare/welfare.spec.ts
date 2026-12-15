import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Welfare } from './welfare';

describe('Welfare', () => {
  let component: Welfare;
  let fixture: ComponentFixture<Welfare>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Welfare],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Welfare);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load schemes and compute document readiness score', () => {
    const req = httpMock.expectOne('http://localhost:5013/api/WelfareSchemes');
    req.flush([
      {
        id: 1,
        schemeName: 'Education Assistance',
        description: 'Scholarship support',
        eligibility: 'Wards of personnel',
        requiredDocuments: 'ID Card | Marksheet | Fee Receipt | Bank Passbook',
        applicationProcess: 'Apply online',
        category: 'Education',
        officialWebsite: 'https://ksb.gov.in/'
      }
    ]);
    fixture.detectChanges();

    expect(component.loading()).toBe(false);
    expect(component.schemes().length).toBe(1);

    const scheme = component.schemes()[0];
    component.toggleChecklist(scheme);
    component.toggleDocument(scheme, 'ID Card');
    component.toggleDocument(scheme, 'Marksheet');
    component.toggleDocument(scheme, 'Fee Receipt');

    expect(component.readinessResult()?.readinessPercentage).toBe(75);
    expect(component.readinessResult()?.missingDocuments).toEqual(['Bank Passbook']);
  });
});
