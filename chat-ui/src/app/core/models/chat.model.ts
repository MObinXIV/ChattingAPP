export interface ChatResponse {
  id: string;
  name: string;
  unreadCount: number;
  lastMessage?: string | null;
  lastMessageTime?: string | null;
  recipientOnline?: boolean;
  isRecipientOnline?: boolean;
  senderId: string;
  receiverId: string;
}

export function isChatRecipientOnline(chat: ChatResponse): boolean {
  return Boolean(chat.recipientOnline ?? chat.isRecipientOnline ?? false);
}
