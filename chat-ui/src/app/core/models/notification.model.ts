import { MessageType } from './message.model';

export type NotificationType = 'SEEN' | 'MESSAGE' | 'IMAGE' | 'AUDIO' | 'VIDEO';

export interface Notification {
  chatId: string;
  content?: string | null;
  senderId: string;
  receiverId: string;
  chatName?: string | null;
  messageType?: MessageType | null;
  type: NotificationType;
  media?: string | null;
}
