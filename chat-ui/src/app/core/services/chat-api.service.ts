import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ChatResponse } from '../models/chat.model';
import { StringResponse } from '../models/string-response.model';

@Injectable({
  providedIn: 'root',
})
export class ChatApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/v1/chats`;

  getChats(): Observable<ChatResponse[]> {
    return this.http.get<ChatResponse[]>(this.baseUrl);
  }

  createChat(senderId: string, receiverId: string): Observable<StringResponse> {
    const params = new HttpParams()
      .set('sender-id', senderId)
      .set('receiver-id', receiverId);

    return this.http.post<StringResponse>(this.baseUrl, null, { params });
  }
}
