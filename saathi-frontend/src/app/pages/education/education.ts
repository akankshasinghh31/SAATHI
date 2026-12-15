import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  imports: [],
  selector: 'app-education',
  styleUrl: './education.css',
  templateUrl: './education.html',
})
export class Education {
  constructor(
    public authService: AuthService,
    private router: Router
  ) {}

  scholarships = [
    {
      title: 'PM Scholarship (PMSS)',
      category: 'College Study',
      description: 'Monthly money help for college, engineering, or medical fees.',
      eligibility: 'Children and widows of retired soldiers studying in college.',
      icon: '🎓',
      website: 'https://www.desw.gov.in/prime-ministers-scholarship-scheme-pmss'
    },
    {
      title: 'School & College Help (KSB)',
      category: 'School & College',
      description: 'Yearly money help for school fees, uniforms, and books.',
      eligibility: 'Children of retired soldiers who pass their school exams.',
      icon: '📚',
      website: 'https://www.desw.gov.in/ksb-welfare-schemes'
    },
    {
      title: 'State Education Help',
      category: 'State Support',
      description: 'Extra fee and hostel help from your state Sainik office.',
      eligibility: 'Rules are different in each state. Ask your nearest Sainik office.',
      icon: '🏛️',
      website: 'https://www.desw.gov.in/ksb-welfare-schemes'
    }
  ];

  usefulLinks = [
    {
      title: 'Kendriya Sainik Board',
      description: 'Main site for soldier family scholarships and fee help.',
      url: 'https://ksb.gov.in/'
    },
    {
      title: 'Ex-Servicemen Welfare Site',
      description: 'Government page with easy info on study and family help.',
      url: 'https://www.desw.gov.in/'
    },
    {
      title: 'National Scholarship Portal',
      description: 'One site to see all central and state scholarships.',
      url: 'https://scholarships.gov.in/'
    }
  ];

  goToDashboard(): void {
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
    } else {
      this.router.navigate(['/']);
    }
  }
}
