import {
  AfterViewChecked,
  Component,
  ElementRef,
  HostListener,
  ViewChild,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChatResponse } from '../../../../core/models/chat.model';
import { MessageResponse } from '../../../../core/models/message.model';
import {
  buildMediaDataUrl,
  formatDateDivider,
  formatLastSeen,
  formatMessageTime,
  isSameDay,
} from '../../../../core/utils/media.utils';
import { AvatarComponent } from '../../../../shared/components/avatar/avatar.component';

const EMOJI_PALETTE = [
  '😀', '😂', '🥹', '😍', '🥰', '😎', '🤔', '😅',
  '🙌', '👏', '🔥', '❤️', '💯', '🎉', '👍', '👎',
  '🙏', '🤝', '✨', '🚀', '💬', '📸', '🎧', '✅',
];

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

@Component({
  selector: 'app-chat-window',
  standalone: true,
  imports: [FormsModule, AvatarComponent],
  templateUrl: './chat-window.component.html',
  styleUrl: './chat-window.component.scss',
})
export class ChatWindowComponent implements AfterViewChecked {
  readonly chat = input.required<ChatResponse>();
  readonly currentUserId = input.required<string>();
  readonly messages = input<MessageResponse[]>([]);
  readonly isLoadingMessages = input<boolean>(false);
  readonly isSending = input<boolean>(false);
  readonly isUploading = input<boolean>(false);
  readonly recipientOnline = input<boolean>(false);
  readonly recipientLastSeen = input<string | null>(null);

  readonly sendText = output<string>();
  readonly uploadFile = output<File>();
  readonly uploadRejected = output<string>();
  readonly backClicked = output<void>();
  readonly deleteMsg = output<number>();
  readonly updateMsg = output<{ id: number; content: string }>();

  @ViewChild('messagesContainer') private messagesContainer?: ElementRef<HTMLDivElement>;
  @ViewChild('fileInput') private fileInput?: ElementRef<HTMLInputElement>;

  protected readonly draftMessage = signal('');
  protected readonly showEmojiPicker = signal(false);
  protected readonly showSearchBar = signal(false);
  protected readonly messageSearchQuery = signal('');
  protected readonly previewImageUrl = signal<string | null>(null);
  protected readonly isDragOver = signal(false);
  protected readonly emojis = EMOJI_PALETTE;

  // context menu state
  protected readonly contextMenu = signal<{ x: number; y: number; message: MessageResponse } | null>(null);
  protected readonly editingMessageId = signal<number | null>(null);
  protected readonly editingContent = signal('');

  protected readonly matchCount = computed(() => {
    const query = this.messageSearchQuery().trim().toLowerCase();
    if (!query) {
      return 0;
    }
    return this.messages().filter((m) => m.content?.toLowerCase().includes(query)).length;
  });

  private lastMessageCount = 0;
  private lastChatId = '';

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.previewImageUrl()) { this.closeImagePreview(); return; }
    if (this.contextMenu()) { this.closeContextMenu(); return; }
    if (this.editingMessageId()) { this.cancelEdit(); return; }
    if (this.showEmojiPicker()) { this.showEmojiPicker.set(false); return; }
    if (this.showSearchBar()) { this.closeSearch(); }
  }

  @HostListener('document:click')
  protected onDocumentClick(): void {
    this.closeContextMenu();
  }

  protected onMessageRightClick(event: MouseEvent, message: MessageResponse): void {
    if (!this.isOwnMessage(message)) return;
    event.preventDefault();
    event.stopPropagation();
    this.contextMenu.set({ x: event.clientX, y: event.clientY, message });
  }

  protected closeContextMenu(): void {
    this.contextMenu.set(null);
  }

  protected startEdit(message: MessageResponse): void {
    this.closeContextMenu();
    this.editingMessageId.set(message.id!);
    this.editingContent.set(message.content ?? '');
  }

  protected confirmEdit(): void {
    const id = this.editingMessageId();
    const content = this.editingContent().trim();
    if (id && content) {
      this.updateMsg.emit({ id, content });
    }
    this.cancelEdit();
  }

  protected cancelEdit(): void {
    this.editingMessageId.set(null);
    this.editingContent.set('');
  }

  protected confirmDelete(message: MessageResponse): void {
    this.closeContextMenu();
    if (message.id) {
      this.deleteMsg.emit(message.id);
    }
  }

  ngAfterViewChecked(): void {
    const currentChatId = this.chat().id;
    const count = this.messages().length;
    if (currentChatId !== this.lastChatId || count !== this.lastMessageCount) {
      this.lastChatId = currentChatId;
      this.lastMessageCount = count;
      this.scrollToBottom();
    }
  }

  protected get peerId(): string {
    const currentChat = this.chat();
    return currentChat.senderId === this.currentUserId()
      ? currentChat.receiverId
      : currentChat.senderId;
  }

  protected get statusLabel(): string {
    if (this.recipientOnline()) {
      return 'online';
    }
    return this.recipientLastSeen() ? formatLastSeen(this.recipientLastSeen()) : 'offline';
  }

  protected isOwnMessage(message: MessageResponse): boolean {
    return message.senderId === this.currentUserId();
  }

  protected shouldShowDateDivider(index: number): boolean {
    const list = this.messages();
    const current = list[index];
    if (!current?.createdAt) {
      return false;
    }
    if (index === 0) {
      return true;
    }
    const previous = list[index - 1];
    return !isSameDay(previous?.createdAt, current.createdAt);
  }

  protected isGroupedWithPrevious(index: number): boolean {
    if (index === 0 || this.shouldShowDateDivider(index)) {
      return false;
    }
    const list = this.messages();
    return list[index - 1]?.senderId === list[index]?.senderId;
  }

  protected getDateDividerLabel(isoDate: string | null | undefined): string {
    return formatDateDivider(isoDate);
  }

  protected isMessageHighlighted(message: MessageResponse): boolean {
    const query = this.messageSearchQuery().trim().toLowerCase();
    if (!query || !message.content) {
      return false;
    }
    return message.content.toLowerCase().includes(query);
  }

  protected getMediaUrl(message: MessageResponse): string | null {
    return buildMediaDataUrl(message.media, message.type);
  }

  protected formatTime(isoDate: string | null | undefined): string {
    return formatMessageTime(isoDate);
  }

  protected handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.submitMessage();
    }
  }

  protected onPaste(event: ClipboardEvent): void {
    const items = event.clipboardData?.items;
    if (!items) {
      return;
    }
    for (const item of Array.from(items)) {
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) {
          event.preventDefault();
          this.handleFileUpload(file);
          return;
        }
      }
    }
  }

  protected onDragOver(event: DragEvent): void {
    if (event.dataTransfer?.types.includes('Files')) {
      event.preventDefault();
      this.isDragOver.set(true);
    }
  }

  protected onDragLeave(event: DragEvent): void {
    if (event.currentTarget === event.target) {
      this.isDragOver.set(false);
    }
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.handleFileUpload(file);
    }
  }

  protected submitMessage(): void {
    const text = this.draftMessage().trim();
    if (!text || this.isSending()) {
      return;
    }
    this.sendText.emit(text);
    this.draftMessage.set('');
    this.showEmojiPicker.set(false);
  }

  protected toggleEmojiPicker(): void {
    this.showEmojiPicker.update((open) => !open);
  }

  protected toggleSearch(): void {
    if (this.showSearchBar()) {
      this.closeSearch();
    } else {
      this.showSearchBar.set(true);
    }
  }

  protected closeSearch(): void {
    this.showSearchBar.set(false);
    this.messageSearchQuery.set('');
  }

  protected appendEmoji(emoji: string): void {
    this.draftMessage.update((current) => `${current}${emoji}`);
  }

  protected triggerFilePicker(): void {
    this.fileInput?.nativeElement.click();
  }

  protected onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (file) {
      this.handleFileUpload(file);
    }
    inputEl.value = '';
  }

  protected openImagePreview(url: string | null): void {
    if (url) {
      this.previewImageUrl.set(url);
    }
  }

  protected closeImagePreview(): void {
    this.previewImageUrl.set(null);
  }

  private handleFileUpload(file: File): void {
    if (this.isUploading()) {
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      this.uploadRejected.emit('File exceeds the 50 MB upload limit.');
      return;
    }
    this.uploadFile.emit(file);
  }

  private scrollToBottom(): void {
    const el = this.messagesContainer?.nativeElement;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }
}
