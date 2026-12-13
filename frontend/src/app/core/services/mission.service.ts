import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  MissionDetail,
  MissionRequest,
  MissionSummary,
  MissionUpdateRequest
} from '../models/mission.model';

@Injectable({ providedIn: 'root' })
export class MissionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/missions';

  list(unitId?: number | null): Observable<MissionSummary[]> {
    if (unitId != null) {
      return this.http.get<MissionSummary[]>(this.baseUrl, { params: { unitId } });
    }
    return this.http.get<MissionSummary[]>(this.baseUrl);
  }

  get(id: number): Observable<MissionDetail> {
    return this.http.get<MissionDetail>(`${this.baseUrl}/${id}`);
  }

  create(request: MissionRequest): Observable<MissionDetail> {
    return this.http.post<MissionDetail>(this.baseUrl, request);
  }

  update(id: number, request: MissionUpdateRequest): Observable<MissionDetail> {
    return this.http.put<MissionDetail>(`${this.baseUrl}/${id}`, request);
  }

  assign(id: number, personnelIds: number[]): Observable<MissionDetail> {
    return this.http.post<MissionDetail>(`${this.baseUrl}/${id}/assign`, { personnelIds });
  }

  unassign(id: number, personnelId: number): Observable<MissionDetail> {
    return this.http.delete<MissionDetail>(`${this.baseUrl}/${id}/assign/${personnelId}`);
  }

  start(id: number): Observable<MissionDetail> {
    return this.http.post<MissionDetail>(`${this.baseUrl}/${id}/start`, null);
  }

  complete(id: number): Observable<MissionDetail> {
    return this.http.post<MissionDetail>(`${this.baseUrl}/${id}/complete`, null);
  }

  cancel(id: number, reason: string): Observable<MissionDetail> {
    return this.http.post<MissionDetail>(`${this.baseUrl}/${id}/cancel`, { reason });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
