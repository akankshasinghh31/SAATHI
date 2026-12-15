import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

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
  private readonly apiUrl = 'http://localhost:5013/api/EmergencyContacts';

  constructor(private http: HttpClient) {}

  getContacts(): Observable<EmergencyContactModel[]> {
    return this.http.get<EmergencyContactModel[]>(this.apiUrl);
  }
}
