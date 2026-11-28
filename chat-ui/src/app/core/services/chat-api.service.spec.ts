import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { ChatApiService } from './chat-api.service';

describe('ChatApiService', () => {
  let service: ChatApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ChatApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch chats for the authenticated user', () => {
    const mockChats = [
      {
        id: 'chat-1',
        name: 'Alice Smith',
        unreadCount: 2,
        lastMessage: 'Hey there',
        recipientOnline: true,
        senderId: 'u1',
        receiverId: 'u2',
      },
    ];

    service.getChats().subscribe((chats) => {
      expect(chats.length).toBe(1);
      expect(chats[0].name).toBe('Alice Smith');
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/api/v1/chats`);
    expect(req.request.method).toBe('GET');
    req.flush(mockChats);
  });

  it('should create a chat with sender-id and receiver-id query params', () => {
    service.createChat('user-1', 'user-2').subscribe((res) => {
      expect(res.response).toBe('new-chat-id');
    });

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${environment.apiUrl}/api/v1/chats` &&
        r.params.get('sender-id') === 'user-1' &&
        r.params.get('receiver-id') === 'user-2'
    );
    expect(req.request.method).toBe('POST');
    req.flush({ response: 'new-chat-id' });
  });
});
