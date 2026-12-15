import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface WelfareSchemeModel {
  id: number;
  schemeName: string;
  description: string;
  eligibility: string;
  requiredDocuments: string;
  applicationProcess: string;
  category: string;
  officialWebsite: string;
  createdAt?: string;
}

export interface MatchedScheme {
  id: number;
  schemeName: string;
  category: string;
  description: string;
  eligibility: string;
  applicationProcess: string;
  officialWebsite: string;
  requiredDocumentsList: string[];
  matchScore: number;
}

export interface BenefitQueryResponse {
  answer: string;
  suggestedRoute: string;
  disclaimer: string;
  matchedSchemes: MatchedScheme[];
}

export interface ReadinessCheckResponse {
  schemeId: number;
  schemeName: string;
  totalRequired: number;
  readyCount: number;
  readinessPercentage: number;
  missingDocuments: string[];
  summary: string;
}

@Injectable({
  providedIn: 'root'
})
export class WelfareScheme {
  private readonly apiUrl = 'http://localhost:5013/api/WelfareSchemes';
  private readonly guideUrl = 'http://localhost:5013/api/BenefitGuide';

  constructor(private http: HttpClient) {}

  getSchemes(): Observable<WelfareSchemeModel[]> {
    return this.http.get<WelfareSchemeModel[]>(this.apiUrl);
  }

  recommendBenefits(query: string, language = 'en-IN'): Observable<BenefitQueryResponse> {
    return this.http.post<BenefitQueryResponse>(`${this.guideUrl}/recommend`, {
      query,
      language
    });
  }

  checkReadiness(
    schemeId: number,
    availableDocuments: string[]
  ): Observable<ReadinessCheckResponse> {
    return this.http.post<ReadinessCheckResponse>(`${this.guideUrl}/readiness`, {
      schemeId,
      availableDocuments
    });
  }
}
