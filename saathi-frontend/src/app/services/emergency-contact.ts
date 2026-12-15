import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

export interface EmergencyContactModel {
  id: number;
  contactName: string;
  contactNumber: string;
  contactType: string;
  description: string;
  availableHours: string;
}

@Injectable({
  providedIn: 'root'
})
export class EmergencyContact {
  private readonly apiUrl = `${API_BASE_URL}/EmergencyContacts`;

  constructor(private http: HttpClient) {}

  getContacts(): Observable<EmergencyContactModel[]> {
    return this.http.get<EmergencyContactModel[]>(this.apiUrl);
  }
}
