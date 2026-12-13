import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Base, BaseRequest } from '../models/base.model';

@Injectable({ providedIn: 'root' })
export class BaseService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/bases';

  list(): Observable<Base[]> {
    return this.http.get<Base[]>(this.baseUrl);
  }

  create(request: BaseRequest): Observable<Base> {
    return this.http.post<Base>(this.baseUrl, request);
  }
}
