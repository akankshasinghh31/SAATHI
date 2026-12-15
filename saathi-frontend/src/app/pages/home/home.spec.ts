import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Home } from './home';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should render 4 service cards, no emergency-info section, and distinct about highlights', () => {
    expect(component).toBeTruthy();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('SAATHI');
    expect(compiled.querySelectorAll('.service-card').length).toBe(4);
    expect(compiled.querySelector('#emergency-info')).toBeNull();
    expect(compiled.querySelectorAll('.about-highlights > div').length).toBe(4);
    expect(compiled.textContent).toContain('Verified Portals');
    const heroImg = compiled.querySelector('img.hero-family-photo') as HTMLImageElement | null;
    expect(heroImg).toBeTruthy();
    expect(heroImg?.getAttribute('src')).toBe('/soldier-family.jpg');
  });
});
