export type MessageState = 'SENT' | 'SEEN';

export type MessageType = 'TEXT' | 'IMAGE' | 'AUDIO' | 'VIDEO';

export interface MessageRequest {
  content: string;
  senderId: string;
  receiverId: string;
  type: MessageType;
  chatId: string;
}

export interface MessageResponse {
  id?: number;
  content?: string | null;
  type: MessageType;
  state: MessageState;
  senderId: string;
  receiverId: string;
  createdAt?: string | null;
  media?: string | null;
  edited?: boolean;
}
