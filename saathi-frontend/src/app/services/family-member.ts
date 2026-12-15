import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

export interface FamilyMemberModel {
  id?: number;
  userId: number;
  fullName: string;
  relationship: string;
  phoneNumber: string;
  emergencyDetails: string;
  shareLocationEnabled?: boolean;
  lastSharedLocation?: string;
  createdAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class FamilyMemberService {
  private readonly apiUrl = `${API_BASE_URL}/FamilyMembers`;

  constructor(private http: HttpClient) {}

  getFamilyMembers(userId?: number): Observable<FamilyMemberModel[]> {
    let params = new HttpParams();
    if (userId && userId > 0) {
      params = params.set('userId', userId.toString());
    }
    return this.http.get<FamilyMemberModel[]>(this.apiUrl, { params });
  }

  addFamilyMember(member: FamilyMemberModel): Observable<FamilyMemberModel> {
    return this.http.post<FamilyMemberModel>(this.apiUrl, member);
  }

  updateLocationSharing(
    id: number,
    shareLocationEnabled: boolean,
    lastSharedLocation?: string
  ): Observable<FamilyMemberModel> {
    return this.http.put<FamilyMemberModel>(`${this.apiUrl}/${id}/location`, {
      shareLocationEnabled,
      lastSharedLocation
    });
  }

  deleteFamilyMember(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
