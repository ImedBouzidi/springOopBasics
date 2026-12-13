import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PageResponse } from '../models/common.model';
import {
  PersonnelCreateRequest,
  PersonnelDetail,
  PersonnelSummary,
  PersonnelUpdateRequest,
  PromotionResponse
} from '../models/personnel.model';

@Injectable({ providedIn: 'root' })
export class PersonnelService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/personnel';

  list(page: number, size: number, sort: string, unitId?: number | null, search?: string)
    : Observable<PageResponse<PersonnelSummary>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('sort', sort);

    if (unitId != null) {
      params = params.set('unitId', unitId);
    }
    if (search?.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<PageResponse<PersonnelSummary>>(this.baseUrl, { params });
  }

  get(id: number): Observable<PersonnelDetail> {
    return this.http.get<PersonnelDetail>(`${this.baseUrl}/${id}`);
  }

  create(request: PersonnelCreateRequest): Observable<PersonnelDetail> {
    return this.http.post<PersonnelDetail>(this.baseUrl, request);
  }

  update(id: number, request: PersonnelUpdateRequest): Observable<PersonnelDetail> {
    return this.http.put<PersonnelDetail>(`${this.baseUrl}/${id}`, request);
  }

  promote(id: number, policy: string): Observable<PromotionResponse> {
    const params = new HttpParams().set('policy', policy);
    return this.http.post<PromotionResponse>(`${this.baseUrl}/${id}/promote`, null, { params });
  }

  setActive(id: number, active: boolean): Observable<PersonnelDetail> {
    const params = new HttpParams().set('active', active);
    return this.http.patch<PersonnelDetail>(`${this.baseUrl}/${id}/active`, null, { params });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
