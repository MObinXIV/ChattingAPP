import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChatResponse } from '../../../../core/models/chat.model';
import {
  UserResponse,
  getUserDisplayName,
  isUserOnline,
} from '../../../../core/models/user.model';
import { formatChatListTime, formatLastSeen } from '../../../../core/utils/media.utils';
import { AvatarComponent } from '../../../../shared/components/avatar/avatar.component';

@Component({
  selector: 'app-chat-list',
  standalone: true,
  imports: [FormsModule, AvatarComponent],
  templateUrl: './chat-list.component.html',
  styleUrl: './chat-list.component.scss',
})
export class ChatListComponent {
  readonly chats = input<ChatResponse[]>([]);
  readonly users = input<UserResponse[]>([]);
  readonly selectedChatId = input<string | null>(null);
  readonly currentUserId = input<string>('');
  readonly isLoadingChats = input<boolean>(false);
  readonly isLoadingUsers = input<boolean>(false);
  readonly showNewChatPanel = input<boolean>(false);

  readonly chatSelected = output<ChatResponse>();
  readonly userSelected = output<UserResponse>();
  readonly toggleNewChat = output<boolean>();
  readonly refreshRequested = output<void>();

  protected readonly searchQuery = signal('');

  protected readonly filteredChats = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const allChats = this.chats();
    if (!query) {
      return allChats;
    }
    return allChats.filter(
      (chat) =>
        chat.name?.toLowerCase().includes(query) ||
        chat.lastMessage?.toLowerCase().includes(query)
    );
  });

  protected readonly filteredUsers = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const allUsers = this.users();
    if (!query) {
      return allUsers;
    }
    return allUsers.filter((user) => {
      const name = getUserDisplayName(user).toLowerCase();
      const email = (user.email ?? '').toLowerCase();
      return name.includes(query) || email.includes(query);
    });
  });

  protected isRecipientOnlineForChat(chat: ChatResponse): boolean {
    const peerId = chat.senderId === this.currentUserId() ? chat.receiverId : chat.senderId;
    const matchedUser = this.users().find((u) => u.id === peerId);
    if (matchedUser) {
      return isUserOnline(matchedUser);
    }
    return Boolean(chat.recipientOnline ?? chat.isRecipientOnline ?? false);
  }

  protected getPeerId(chat: ChatResponse): string {
    return chat.senderId === this.currentUserId() ? chat.receiverId : chat.senderId;
  }

  protected getUserName(user: UserResponse): string {
    return getUserDisplayName(user);
  }

  protected getUserOnline(user: UserResponse): boolean {
    return isUserOnline(user);
  }

  protected getUserStatusText(user: UserResponse): string {
    if (isUserOnline(user)) {
      return 'online';
    }
    return user.lastSeen ? formatLastSeen(user.lastSeen) : user.email || 'offline';
  }

  protected formatTime(isoTime: string | null | undefined): string {
    return formatChatListTime(isoTime);
  }

  protected openNewChat(): void {
    this.searchQuery.set('');
    this.toggleNewChat.emit(true);
  }

  protected closeNewChat(): void {
    this.searchQuery.set('');
    this.toggleNewChat.emit(false);
  }

  protected selectChat(chat: ChatResponse): void {
    this.chatSelected.emit(chat);
  }

  protected selectUser(user: UserResponse): void {
    this.userSelected.emit(user);
  }
}
