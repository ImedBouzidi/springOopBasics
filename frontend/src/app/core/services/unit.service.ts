import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Unit, UnitRequest } from '../models/unit.model';

@Injectable({ providedIn: 'root' })
export class UnitService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/units';

  list(): Observable<Unit[]> {
    return this.http.get<Unit[]>(this.baseUrl);
  }

  get(id: number): Observable<Unit> {
    return this.http.get<Unit>(`${this.baseUrl}/${id}`);
  }

  create(request: UnitRequest): Observable<Unit> {
    return this.http.post<Unit>(this.baseUrl, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
