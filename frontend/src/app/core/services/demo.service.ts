import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { OopDemo, StructureDemo } from '../models/demo.model';

@Injectable({ providedIn: 'root' })
export class DemoService {
  private readonly http = inject(HttpClient);

  oop(): Observable<OopDemo> {
    return this.http.get<OopDemo>('/api/demo/oop');
  }

  structures(): Observable<StructureDemo> {
    return this.http.get<StructureDemo>('/api/demo/structures');
  }
}
