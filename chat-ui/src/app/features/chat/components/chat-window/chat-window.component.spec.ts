import { TestBed } from '@angular/core/testing';
import { ChatResponse } from '../../../../core/models/chat.model';
import { MessageResponse } from '../../../../core/models/message.model';
import { ChatWindowComponent } from './chat-window.component';

describe('ChatWindowComponent', () => {
  const sampleChat: ChatResponse = {
    id: 'c1',
    name: 'Alice Johnson',
    unreadCount: 0,
    senderId: 'me',
    receiverId: 'u-alice',
  };

  const sampleMessages: MessageResponse[] = [
    {
      id: 1,
      content: 'Hi Alice!',
      type: 'TEXT',
      state: 'SEEN',
      senderId: 'me',
      receiverId: 'u-alice',
      createdAt: '2026-11-26T10:00:00',
    },
    {
      id: 2,
      content: 'Hello!',
      type: 'TEXT',
      state: 'SENT',
      senderId: 'u-alice',
      receiverId: 'me',
      createdAt: '2026-11-26T10:01:00',
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatWindowComponent],
    }).compileComponents();
  });

  it('should render messages with seen indicator for own messages', () => {
    const fixture = TestBed.createComponent(ChatWindowComponent);
    fixture.componentRef.setInput('chat', sampleChat);
    fixture.componentRef.setInput('currentUserId', 'me');
    fixture.componentRef.setInput('messages', sampleMessages);
    fixture.componentRef.setInput('recipientOnline', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Hi Alice!');
    expect(el.textContent).toContain('Hello!');
    expect(el.querySelector('.peer-status--online')?.textContent?.trim()).toBe('online');
    expect(el.querySelectorAll('.read-ticks--seen').length).toBe(1);
  });

  it('should emit sendText when Enter is pressed with non-empty text', () => {
    const fixture = TestBed.createComponent(ChatWindowComponent);
    fixture.componentRef.setInput('chat', sampleChat);
    fixture.componentRef.setInput('currentUserId', 'me');
    const spy = spyOn(fixture.componentInstance.sendText, 'emit');
    fixture.detectChanges();

    const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    textarea.value = 'Testing message';
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    textarea.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(spy).toHaveBeenCalledWith('Testing message');
  });

  it('should render date dividers and highlight matching messages in search', () => {
    const fixture = TestBed.createComponent(ChatWindowComponent);
    fixture.componentRef.setInput('chat', sampleChat);
    fixture.componentRef.setInput('currentUserId', 'me');
    fixture.componentRef.setInput('messages', sampleMessages);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.date-divider').length).toBe(1);

    const searchToggle = el.querySelector('button[aria-label="Search messages"]') as HTMLButtonElement;
    searchToggle.click();
    fixture.detectChanges();

    const searchInput = el.querySelector('.in-chat-search input') as HTMLInputElement;
    searchInput.value = 'Alice';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(el.querySelectorAll('.bubble--highlight').length).toBe(1);
    expect(el.querySelector('.match-count')?.textContent?.trim()).toBe('1 found');
  });
});
