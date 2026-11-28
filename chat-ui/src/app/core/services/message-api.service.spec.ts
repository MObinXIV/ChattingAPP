import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { MessageApiService } from './message-api.service';

describe('MessageApiService', () => {
  let service: MessageApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(MessageApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch messages for a chat', () => {
    service.getChatMessages('chat-42').subscribe((msgs) => {
      expect(msgs.length).toBe(1);
      expect(msgs[0].content).toBe('Hello');
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/api/v1/messages/chat/chat-42`);
    expect(req.request.method).toBe('GET');
    req.flush([
      {
        id: 1,
        content: 'Hello',
        type: 'TEXT',
        state: 'SENT',
        senderId: 'u1',
        receiverId: 'u2',
      },
    ]);
  });

  it('should send a text message payload', () => {
    const payload = {
      content: 'Hi!',
      senderId: 'u1',
      receiverId: 'u2',
      type: 'TEXT' as const,
      chatId: 'chat-42',
    };

    service.sendMessage(payload).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/api/v1/messages`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(null);
  });

  it('should upload media as multipart FormData with chat-id param', () => {
    const file = new File(['abc'], 'photo.png', { type: 'image/png' });

    service.uploadMedia('chat-42', file).subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${environment.apiUrl}/api/v1/messages/upload-media` &&
        r.params.get('chat-id') === 'chat-42'
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBeTrue();
    expect((req.request.body as FormData).get('file')).toBe(file);
    req.flush(null);
  });

  it('should mark chat messages as seen via PATCH', () => {
    service.markMessagesAsSeen('chat-42').subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${environment.apiUrl}/api/v1/messages` &&
        r.params.get('chat-id') === 'chat-42'
    );
    expect(req.request.method).toBe('PATCH');
    req.flush(null);
  });
});
