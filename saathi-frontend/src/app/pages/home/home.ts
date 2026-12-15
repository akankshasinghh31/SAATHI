import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home {
  constructor(private router: Router) {}

  goToLogin(): void {
    this.router.navigate(['/login']);
  }

  goToServices(): void {
    document.getElementById('services')?.scrollIntoView({
      behavior: 'smooth'
    });
  }

  goToEmergency(): void {
    this.router.navigate(['/emergency']);
  }

  goToAbout(): void {
    document.getElementById('about')?.scrollIntoView({
      behavior: 'smooth'
    });
  }
}
