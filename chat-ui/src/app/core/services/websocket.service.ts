import { Injectable, OnDestroy, signal } from '@angular/core';
import { Client, IMessage, StompSubscription } from '@stomp/stompjs';
import { Observable, Subject } from 'rxjs';
import SockJS from 'sockjs-client';
import { environment } from '../../../environments/environment';
import { Notification } from '../models/notification.model';

export type WsConnectionState = 'disconnected' | 'connecting' | 'connected';

@Injectable({
  providedIn: 'root',
})
export class WebSocketService implements OnDestroy {
  private client: Client | null = null;
  private subscription: StompSubscription | null = null;
  private readonly notificationSubject = new Subject<Notification>();

  readonly connectionState = signal<WsConnectionState>('disconnected');
  readonly notifications$: Observable<Notification> = this.notificationSubject.asObservable();

  connect(userId: string, tokenProvider: () => Promise<string | undefined>): void {
    if (!userId) {
      return;
    }

    if (this.client?.active) {
      return;
    }

    this.connectionState.set('connecting');

    this.client = new Client({
      webSocketFactory: () => new SockJS(environment.wsUrl),
      beforeConnect: async () => {
        const token = await tokenProvider();
        if (token && this.client) {
          this.client.connectHeaders = {
            Authorization: `Bearer ${token}`,
          };
        }
      },
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      debug: (msg) => console.debug('[STOMP]', msg),
      onConnect: (frame) => {
        console.log('[WS] Connected. Session:', frame.headers['session']);
        this.connectionState.set('connected');
        this.subscribeToUserNotifications();
      },
      onDisconnect: () => {
        console.log('[WS] Disconnected');
        this.connectionState.set('disconnected');
      },
      onWebSocketClose: () => {
        if (this.client?.active) {
          this.connectionState.set('connecting');
        } else {
          this.connectionState.set('disconnected');
        }
      },
      onStompError: (frame) => {
        console.error('[STOMP] Error:', frame.headers['message'], frame.body);
      },
    });

    this.client.activate();
  }

  disconnect(): void {
    this.subscription?.unsubscribe();
    this.subscription = null;

    if (this.client) {
      void this.client.deactivate();
      this.client = null;
    }
    this.connectionState.set('disconnected');
  }

  ngOnDestroy(): void {
    this.disconnect();
    this.notificationSubject.complete();
  }

  private subscribeToUserNotifications(): void {
    this.subscription?.unsubscribe();
    // Spring resolves this user destination to the current user's private queue.
    this.subscription =
      this.client?.subscribe('/user/queue/chat', (frame: IMessage) => {
        try {
          const payload = JSON.parse(frame.body) as Notification;
          this.notificationSubject.next(payload);
        } catch (err) {
          console.error('Failed to parse WebSocket notification:', err);
        }
      }) ?? null;
  }
}
