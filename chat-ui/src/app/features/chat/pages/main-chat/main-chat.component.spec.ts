import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { KeycloakService } from '../../../../core/auth/keycloak.service';
import { ChatResponse } from '../../../../core/models/chat.model';
import { Notification } from '../../../../core/models/notification.model';
import { ChatApiService } from '../../../../core/services/chat-api.service';
import { MessageApiService } from '../../../../core/services/message-api.service';
import { UserApiService } from '../../../../core/services/user-api.service';
import { WebSocketService } from '../../../../core/services/websocket.service';
import { MainChatComponent } from './main-chat.component';

describe('MainChatComponent', () => {
  const chat: ChatResponse = {
    id: 'chat-1',
    name: 'Chat partner',
    unreadCount: 0,
    senderId: 'me',
    receiverId: 'peer',
  };

  const mockKeycloak = {
    currentUser: signal({
      id: 'me',
      firstName: 'Test',
      lastName: 'User',
      fullName: 'Test User',
      email: 'test@example.com',
      username: 'test',
      initials: 'TU',
    }),
    userId: signal('me'),
    getValidToken: jasmine.createSpy('getValidToken').and.resolveTo('token'),
    accountManagement: jasmine.createSpy('accountManagement'),
    logout: jasmine.createSpy('logout'),
  };

  const mockChatApi = {
    getChats: jasmine.createSpy('getChats').and.returnValue(of([])),
    createChat: jasmine.createSpy('createChat'),
  };

  const mockMessageApi = {
    getChatMessages: jasmine.createSpy('getChatMessages').and.returnValue(of([])),
    sendMessage: jasmine.createSpy('sendMessage').and.returnValue(of(void 0)),
    uploadMedia: jasmine.createSpy('uploadMedia').and.returnValue(of(void 0)),
    markMessagesAsSeen: jasmine.createSpy('markMessagesAsSeen').and.returnValue(of(void 0)),
  };

  const mockUserApi = {
    getAllUsers: jasmine.createSpy('getAllUsers').and.returnValue(of([])),
  };

  const mockWs = {
    connectionState: signal<'disconnected' | 'connecting' | 'connected'>('connected'),
    notifications$: new Subject<Notification>(),
    connect: jasmine.createSpy('connect'),
    disconnect: jasmine.createSpy('disconnect'),
  };

  beforeEach(async () => {
    mockChatApi.getChats.and.returnValue(of([]));
    mockMessageApi.getChatMessages.and.returnValue(of([]));
    mockMessageApi.markMessagesAsSeen.and.returnValue(of(void 0));
    mockWs.notifications$ = new Subject<Notification>();

    await TestBed.configureTestingModule({
      imports: [MainChatComponent],
      providers: [
        { provide: KeycloakService, useValue: mockKeycloak },
        { provide: ChatApiService, useValue: mockChatApi },
        { provide: MessageApiService, useValue: mockMessageApi },
        { provide: UserApiService, useValue: mockUserApi },
        { provide: WebSocketService, useValue: mockWs },
      ],
    }).compileComponents();
  });

  it('should load chats, users, and connect WebSocket on init', () => {
    const fixture = TestBed.createComponent(MainChatComponent);
    fixture.detectChanges();

    expect(mockChatApi.getChats).toHaveBeenCalled();
    expect(mockUserApi.getAllUsers).toHaveBeenCalled();
    expect(mockWs.connect).toHaveBeenCalled();
  });

  it('marks incoming messages as seen when their chat is opened', () => {
    mockChatApi.getChats.and.returnValue(of([{ ...chat, unreadCount: 1 }]));
    mockMessageApi.getChatMessages.and.returnValue(
      of([
        {
          id: 1,
          content: 'New message',
          type: 'TEXT',
          state: 'SENT',
          senderId: 'peer',
          receiverId: 'me',
        },
      ])
    );

    const fixture = TestBed.createComponent(MainChatComponent);
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.chat-item')?.click();
    fixture.detectChanges();

    expect(mockMessageApi.markMessagesAsSeen).toHaveBeenCalledWith('chat-1');
  });

  it('updates sent-message ticks immediately when a read receipt arrives', () => {
    mockChatApi.getChats.and.returnValue(of([chat]));
    mockMessageApi.getChatMessages.and.returnValue(
      of([
        {
          id: 1,
          content: 'Sent message',
          type: 'TEXT',
          state: 'SENT',
          senderId: 'me',
          receiverId: 'peer',
        },
      ])
    );

    const fixture = TestBed.createComponent(MainChatComponent);
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.chat-item')?.click();
    fixture.detectChanges();

    mockWs.notifications$.next({
      chatId: 'chat-1',
      senderId: 'peer',
      receiverId: 'me',
      type: 'SEEN',
    });
    fixture.detectChanges();

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.read-ticks--seen')
    ).not.toBeNull();
  });
});
