import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { KeycloakService } from '../../../../core/auth/keycloak.service';
import { ChatResponse, isChatRecipientOnline } from '../../../../core/models/chat.model';
import { MessageRequest, MessageResponse } from '../../../../core/models/message.model';
import { Notification } from '../../../../core/models/notification.model';
import {
  UserResponse,
  getUserDisplayName,
  isUserOnline,
} from '../../../../core/models/user.model';
import { ChatApiService } from '../../../../core/services/chat-api.service';
import { MessageApiService } from '../../../../core/services/message-api.service';
import { ThemeService } from '../../../../core/services/theme.service';
import { UserApiService } from '../../../../core/services/user-api.service';
import { WebSocketService } from '../../../../core/services/websocket.service';
import { AvatarComponent } from '../../../../shared/components/avatar/avatar.component';
import { ChatListComponent } from '../../components/chat-list/chat-list.component';
import { ChatWindowComponent } from '../../components/chat-window/chat-window.component';

const BASE_DOCUMENT_TITLE = 'WhatsApp Clone — Chat';

@Component({
  selector: 'app-main-chat',
  standalone: true,
  imports: [AvatarComponent, ChatListComponent, ChatWindowComponent],
  templateUrl: './main-chat.component.html',
  styleUrl: './main-chat.component.scss',
})
export class MainChatComponent implements OnInit {
  private readonly keycloakService = inject(KeycloakService);
  private readonly chatApi = inject(ChatApiService);
  private readonly messageApi = inject(MessageApiService);
  private readonly userApi = inject(UserApiService);
  protected readonly wsService = inject(WebSocketService);
  protected readonly themeService = inject(ThemeService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly currentUser = this.keycloakService.currentUser;
  protected readonly currentUserId = this.keycloakService.userId;

  protected readonly chats = signal<ChatResponse[]>([]);
  protected readonly users = signal<UserResponse[]>([]);
  protected readonly selectedChat = signal<ChatResponse | null>(null);
  protected readonly messages = signal<MessageResponse[]>([]);

  protected readonly isLoadingChats = signal(false);
  protected readonly isLoadingUsers = signal(false);
  protected readonly isLoadingMessages = signal(false);
  protected readonly isSending = signal(false);
  protected readonly isUploading = signal(false);
  protected readonly showNewChatPanel = signal(false);
  protected readonly errorBanner = signal<string | null>(null);

  protected readonly totalUnread = computed(() =>
    this.chats().reduce((sum, chat) => sum + (chat.unreadCount || 0), 0)
  );

  protected readonly selectedRecipientOnline = computed(() => {
    const chat = this.selectedChat();
    if (!chat) {
      return false;
    }
    const peer = this.findPeerUser(chat);
    if (peer) {
      return isUserOnline(peer);
    }
    return isChatRecipientOnline(chat);
  });

  protected readonly selectedRecipientLastSeen = computed(() => {
    const chat = this.selectedChat();
    if (!chat) {
      return null;
    }
    return this.findPeerUser(chat)?.lastSeen ?? null;
  });

  constructor() {
    effect(() => {
      const unread = this.totalUnread();
      document.title = unread > 0 ? `(${unread}) ${BASE_DOCUMENT_TITLE}` : BASE_DOCUMENT_TITLE;
    });
  }

  ngOnInit(): void {
    this.loadChats();
    this.loadUsers();
    this.initWebSocket();

    const presenceInterval = setInterval(() => this.loadUsers(), 45_000);
    this.destroyRef.onDestroy(() => {
      clearInterval(presenceInterval);
      document.title = BASE_DOCUMENT_TITLE;
    });
  }

  protected loadChats(): void {
    this.isLoadingChats.set(true);
    this.chatApi
      .getChats()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (chats) => {
          this.chats.set(chats);
          this.isLoadingChats.set(false);
          const current = this.selectedChat();
          if (current) {
            const updated = chats.find((c) => c.id === current.id);
            if (updated) {
              this.selectedChat.set(updated);
            }
          }
        },
        error: () => {
          this.isLoadingChats.set(false);
          this.showError('Failed to load conversations. Check that Chat-Api is running.');
        },
      });
  }

  protected loadUsers(): void {
    this.isLoadingUsers.set(true);
    this.userApi
      .getAllUsers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (users) => {
          this.users.set(users);
          this.isLoadingUsers.set(false);
        },
        error: () => {
          this.isLoadingUsers.set(false);
        },
      });
  }

  protected onToggleNewChat(open: boolean): void {
    this.showNewChatPanel.set(open);
    if (open) {
      this.loadUsers();
    }
  }

  protected onSelectChat(chat: ChatResponse): void {
    this.selectedChat.set(chat);
    this.showNewChatPanel.set(false);
    this.loadMessagesForChat(chat.id);
  }

  protected onSelectUser(user: UserResponse): void {
    const existing = this.chats().find(
      (chat) => chat.senderId === user.id || chat.receiverId === user.id
    );
    if (existing) {
      this.onSelectChat(existing);
      return;
    }

    const senderId = this.currentUserId();
    if (!senderId) {
      return;
    }

    this.chatApi
      .createChat(senderId, user.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const newChat: ChatResponse = {
            id: res.response,
            name: getUserDisplayName(user),
            unreadCount: 0,
            lastMessage: null,
            lastMessageTime: null,
            recipientOnline: isUserOnline(user),
            senderId,
            receiverId: user.id,
          };
          this.chats.update((list) => [newChat, ...list.filter((c) => c.id !== newChat.id)]);
          this.onSelectChat(newChat);
        },
        error: () => {
          this.showError('Could not start conversation with this user.');
        },
      });
  }

  protected onSendText(content: string): void {
    const chat = this.selectedChat();
    const senderId = this.currentUserId();
    if (!chat || !senderId) {
      return;
    }

    const receiverId = this.getPeerId(chat);
    const request: MessageRequest = {
      content,
      senderId,
      receiverId,
      type: 'TEXT',
      chatId: chat.id,
    };

    this.isSending.set(true);
    this.messageApi
      .sendMessage(request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          const now = new Date().toISOString();
          const sentMessage: MessageResponse = {
            content,
            senderId,
            receiverId,
            type: 'TEXT',
            state: 'SENT',
            createdAt: now,
          };
          this.messages.update((list) => [...list, sentMessage]);
          this.updateChatPreview(chat.id, content, now, false);
          this.isSending.set(false);
        },
        error: () => {
          this.isSending.set(false);
          this.showError('Failed to send message.');
        },
      });
  }

  protected onUploadFile(file: File): void {
    const chat = this.selectedChat();
    if (!chat) {
      return;
    }

    this.isUploading.set(true);
    this.messageApi
      .uploadMedia(chat.id, file)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isUploading.set(false);
          this.updateChatPreview(chat.id, 'Attachment', new Date().toISOString(), false);
          this.loadMessagesForChat(chat.id, false);
        },
        error: () => {
          this.isUploading.set(false);
          this.showError('Failed to upload media file.');
        },
      });
  }

  protected onUploadRejected(reason: string): void {
    this.showError(reason);
  }

  protected onDeleteMessage(messageId: number): void {
    const chat = this.selectedChat();
    if (!chat) return;
    this.messageApi
      .deleteMessage(messageId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.messages.update((list) => list.filter((m) => m.id !== messageId));
        },
        error: () => this.showError('Failed to delete message.'),
      });
  }

  protected onUpdateMessage(event: { id: number; content: string }): void {
    const chat = this.selectedChat();
    const senderId = this.currentUserId();
    if (!chat || !senderId) return;
    const receiverId = this.getPeerId(chat);
    this.messageApi
      .updateMessage(event.id, event.content, senderId, receiverId, chat.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.messages.update((list) =>
            list.map((m) => (m.id === event.id ? { ...m, content: event.content, edited: true } : m))
          );
        },
        error: () => this.showError('Failed to update message.'),
      });
  }

  protected clearSelectedChat(): void {
    this.selectedChat.set(null);
    this.messages.set([]);
  }

  protected openAccountManagement(): void {
    void this.keycloakService.accountManagement();
  }

  protected logout(): void {
    this.wsService.disconnect();
    void this.keycloakService.logout();
  }

  protected dismissError(): void {
    this.errorBanner.set(null);
  }

  private initWebSocket(): void {
    const userId = this.currentUserId();
    if (!userId) {
      return;
    }

    this.wsService.notifications$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((notification) => this.handleNotification(notification));

    this.wsService.connect(userId, () => this.keycloakService.getValidToken());
  }

  private loadMessagesForChat(chatId: string, markSeen = true): void {
    this.isLoadingMessages.set(true);
    this.messageApi
      .getChatMessages(chatId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (msgs) => {
          this.messages.set(msgs);
          this.isLoadingMessages.set(false);

          const currentId = this.currentUserId();
          const hasUnseenIncoming = msgs.some(
            (m) => m.receiverId === currentId && m.state === 'SENT'
          );
          if (markSeen && (hasUnseenIncoming || (this.selectedChat()?.unreadCount ?? 0) > 0)) {
            this.markChatSeen(chatId);
          }
        },
        error: () => {
          this.isLoadingMessages.set(false);
          this.showError('Could not load messages for this chat.');
        },
      });
  }

  private markChatSeen(chatId: string): void {
    this.chats.update((list) =>
      list.map((c) => (c.id === chatId ? { ...c, unreadCount: 0 } : c))
    );
    const active = this.selectedChat();
    if (active?.id === chatId) {
      this.selectedChat.set({ ...active, unreadCount: 0 });
    }

    this.messageApi
      .markMessagesAsSeen(chatId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: () => {
          // Non-fatal if mark-seen fails transiently
        },
      });
  }

  private handleNotification(notification: Notification): void {
    const activeChat = this.selectedChat();

    if (notification.type === 'SEEN') {
      if (activeChat?.id === notification.chatId) {
        const currentId = this.currentUserId();
        this.messages.update((list) =>
          list.map((m) => (m.senderId === currentId ? { ...m, state: 'SEEN' } : m))
        );
      }
      return;
    }

    const msgType =
      notification.messageType ??
      (notification.type === 'MESSAGE' ? 'TEXT' : notification.type);
    const now = new Date().toISOString();
    const incomingMessage: MessageResponse = {
      content: notification.content ?? null,
      type: msgType,
      state: 'SENT',
      senderId: notification.senderId,
      receiverId: notification.receiverId,
      createdAt: now,
      media: notification.media ?? null,
    };

    const preview = msgType === 'TEXT' ? notification.content ?? '' : 'Attachment';
    const existingChat = this.chats().find((c) => c.id === notification.chatId);

    if (!existingChat) {
      this.loadChats();
    }

    if (activeChat?.id === notification.chatId) {
      this.messages.update((list) => [...list, incomingMessage]);
      this.updateChatPreview(notification.chatId, preview, now, false);
      this.markChatSeen(notification.chatId);
    } else if (existingChat) {
      this.updateChatPreview(notification.chatId, preview, now, true);
    }
  }

  private updateChatPreview(
    chatId: string,
    lastMessage: string,
    lastMessageTime: string,
    incrementUnread: boolean
  ): void {
    this.chats.update((list) => {
      const target = list.find((c) => c.id === chatId);
      if (!target) {
        return list;
      }
      const updated: ChatResponse = {
        ...target,
        lastMessage,
        lastMessageTime,
        unreadCount: incrementUnread ? target.unreadCount + 1 : 0,
      };
      return [updated, ...list.filter((c) => c.id !== chatId)];
    });
  }

  private getPeerId(chat: ChatResponse): string {
    return chat.senderId === this.currentUserId() ? chat.receiverId : chat.senderId;
  }

  private findPeerUser(chat: ChatResponse): UserResponse | undefined {
    const peerId = this.getPeerId(chat);
    return this.users().find((u) => u.id === peerId);
  }

  private showError(message: string): void {
    this.errorBanner.set(message);
    setTimeout(() => {
      if (this.errorBanner() === message) {
        this.errorBanner.set(null);
      }
    }, 5000);
  }
}
