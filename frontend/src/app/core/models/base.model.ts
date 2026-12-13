export interface Base {
  id: number;
  code: string;
  name: string;
  location: string;
  unitCount: number;
}

export interface BaseRequest {
  code: string;
  name: string;
  location: string;
}
