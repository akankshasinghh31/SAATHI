import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Admin } from './admin';

describe('Admin', () => {
  let component: Admin;
  let fixture: ComponentFixture<Admin>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Admin],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Admin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load all requests and compute summary counts', () => {
    const req = httpMock.expectOne('http://localhost:5013/api/SupportRequests');
    req.flush([
      {
        id: 1,
        userId: 1,
        requestTitle: 'Medical Support',
        description: 'Need ECHS help',
        requestCategory: 'Medical Assistance',
        priority: 'High',
        status: 'Pending'
      },
      {
        id: 2,
        userId: 1,
        requestTitle: 'Scholarship Query',
        description: 'PMSS form',
        requestCategory: 'Education Support',
        priority: 'Normal',
        status: 'Resolved'
      }
    ]);
    fixture.detectChanges();

    expect(component.stats()).toEqual({
      total: 2,
      pending: 1,
      inProgress: 0,
      resolved: 1
    });
  });
});
