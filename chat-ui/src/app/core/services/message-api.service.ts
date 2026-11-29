import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MessageRequest, MessageResponse } from '../models/message.model';

@Injectable({
  providedIn: 'root',
})
export class MessageApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/v1/messages`;

  getChatMessages(chatId: string): Observable<MessageResponse[]> {
    return this.http.get<MessageResponse[]>(`${this.baseUrl}/chat/${encodeURIComponent(chatId)}`);
  }

  sendMessage(request: MessageRequest): Observable<void> {
    return this.http.post<void>(this.baseUrl, request);
  }

  uploadMedia(chatId: string, file: File): Observable<void> {
    const params = new HttpParams().set('chat-id', chatId);
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<void>(`${this.baseUrl}/upload-media`, formData, { params });
  }

  markMessagesAsSeen(chatId: string): Observable<void> {
    const params = new HttpParams().set('chat-id', chatId);
    return this.http.patch<void>(this.baseUrl, null, { params });
  }

  updateMessage(messageId: number, content: string, senderId: string, receiverId: string, chatId: string): Observable<void> {
    const body: MessageRequest = { content, senderId, receiverId, type: 'TEXT', chatId };
    return this.http.patch<void>(`${this.baseUrl}/${messageId}`, body);
  }

  deleteMessage(messageId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${messageId}`);
  }
}
