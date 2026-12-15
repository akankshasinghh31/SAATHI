import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';
import {
  ReadinessCheckResponse,
  WelfareScheme,
  WelfareSchemeModel
} from '../../services/welfare-scheme';

@Component({
  imports: [CommonModule, FormsModule],
  selector: 'app-welfare',
  styleUrl: './welfare.css',
  templateUrl: './welfare.html',
})
export class Welfare implements OnInit {
  readonly schemes = signal<WelfareSchemeModel[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');

  readonly searchQuery = signal('');
  readonly selectedCategory = signal('All');

  readonly activeChecklistSchemeId = signal<number | null>(null);
  readonly checkedDocsByScheme = signal<Record<number, string[]>>({});
  readonly readinessResult = signal<ReadinessCheckResponse | null>(null);

  readonly categories = computed(() => {
    const unique = new Set(
      this.schemes()
        .map((s) => s.category?.trim())
        .filter((c): c is string => !!c)
    );
    return ['All', ...Array.from(unique)];
  });

  readonly filteredSchemes = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const category = this.selectedCategory();

    return this.schemes().filter((scheme) => {
      const matchesCategory =
        category === 'All' ||
        scheme.category?.toLowerCase() === category.toLowerCase();

      if (!matchesCategory) return false;
      if (!query) return true;

      const haystack = [
        scheme.schemeName,
        scheme.category,
        scheme.description,
        scheme.eligibility,
        scheme.requiredDocuments
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  });

  constructor(
    private welfareService: WelfareScheme,
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadSchemes();
  }

  loadSchemes(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.welfareService.getSchemes().subscribe({
      next: (data) => {
        this.schemes.set(Array.isArray(data) ? data : []);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Welfare schemes error:', error);
        this.errorMessage.set(
          'Unable to load welfare schemes. Please verify the SAATHI backend is running on port 5013.'
        );
        this.loading.set(false);
      }
    });
  }

  parseDocuments(raw: string): string[] {
    if (!raw) return [];
    return raw
      .split(/[|;,]/)
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }

  toggleChecklist(scheme: WelfareSchemeModel): void {
    if (this.activeChecklistSchemeId() === scheme.id) {
      this.activeChecklistSchemeId.set(null);
      this.readinessResult.set(null);
      return;
    }

    this.activeChecklistSchemeId.set(scheme.id);
    this.recomputeReadiness(scheme);
  }

  isDocChecked(schemeId: number, doc: string): boolean {
    const selected = this.checkedDocsByScheme()[schemeId] ?? [];
    return selected.includes(doc);
  }

  toggleDocument(scheme: WelfareSchemeModel, doc: string): void {
    const currentMap = { ...this.checkedDocsByScheme() };
    const currentList = currentMap[scheme.id] ?? [];

    currentMap[scheme.id] = currentList.includes(doc)
      ? currentList.filter((d) => d !== doc)
      : [...currentList, doc];

    this.checkedDocsByScheme.set(currentMap);
    this.recomputeReadiness(scheme);
  }

  private recomputeReadiness(scheme: WelfareSchemeModel): void {
    const required = this.parseDocuments(scheme.requiredDocuments);
    const available = this.checkedDocsByScheme()[scheme.id] ?? [];

    if (required.length === 0) {
      this.readinessResult.set(null);
      return;
    }

    const readyCount = required.filter((doc) => available.includes(doc)).length;
    const missingDocuments = required.filter((doc) => !available.includes(doc));
    const readinessPercentage = Math.round((readyCount * 100) / required.length);

    this.readinessResult.set({
      schemeId: scheme.id,
      schemeName: scheme.schemeName,
      totalRequired: required.length,
      readyCount,
      readinessPercentage,
      missingDocuments,
      summary:
        missingDocuments.length === 0
          ? `All ${required.length} listed documents are ready. Verify details on the official portal.`
          : `${readyCount} of ${required.length} documents ready (${readinessPercentage}%). Missing: ${missingDocuments.join(', ')}.`
    });
  }

  goToDashboard(): void {
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
    } else {
      this.router.navigate(['/']);
    }
  }
}
