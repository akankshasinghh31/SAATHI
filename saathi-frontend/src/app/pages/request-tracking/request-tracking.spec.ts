import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { RequestTracking } from './request-tracking';

describe('RequestTracking', () => {
  let component: RequestTracking;
  let fixture: ComponentFixture<RequestTracking>;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [RequestTracking],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(RequestTracking);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and compute status badge classes', () => {
    expect(component).toBeTruthy();
    expect(component.getStatusClass('In Progress')).toBe('in-progress');
    expect(component.getStatusClass('Resolved')).toBe('resolved');
  });
});
