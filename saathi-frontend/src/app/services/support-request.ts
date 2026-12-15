import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

export interface SupportRequestModel {
  id?: number;
  userId: number;
  requestTitle: string;
  description: string;
  requestCategory: string;
  priority: string;
  status?: string;
  adminNotes?: string;
  createdAt?: string;
  updatedAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class SupportRequest {
  private readonly apiUrl = `${API_BASE_URL}/SupportRequests`;

  constructor(private http: HttpClient) {}

  getRequests(userId?: number, status?: string): Observable<SupportRequestModel[]> {
    let params = new HttpParams();
    if (userId && userId > 0) {
      params = params.set('userId', userId.toString());
    }
    if (status && status !== 'All') {
      params = params.set('status', status);
    }
    return this.http.get<SupportRequestModel[]>(this.apiUrl, { params });
  }

  createRequest(request: SupportRequestModel): Observable<SupportRequestModel> {
    return this.http.post<SupportRequestModel>(this.apiUrl, request);
  }

  updateStatus(
    id: number,
    status: string,
    adminNotes = ''
  ): Observable<SupportRequestModel> {
    return this.http.put<SupportRequestModel>(`${this.apiUrl}/${id}/status`, {
      status,
      adminNotes
    });
  }

  deleteRequest(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
