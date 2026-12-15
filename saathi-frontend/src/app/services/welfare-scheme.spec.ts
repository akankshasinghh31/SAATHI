import { TestBed } from '@angular/core/testing';
import { WelfareScheme } from './welfare-scheme';

describe('WelfareScheme', () => {
  let service: WelfareScheme;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(WelfareScheme);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
