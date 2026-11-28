import { TestBed } from '@angular/core/testing';
import { ChatResponse } from '../../../../core/models/chat.model';
import { UserResponse } from '../../../../core/models/user.model';
import { ChatListComponent } from './chat-list.component';

describe('ChatListComponent', () => {
  const sampleChats: ChatResponse[] = [
    {
      id: 'c1',
      name: 'Alice Johnson',
      unreadCount: 3,
      lastMessage: 'See you soon',
      recipientOnline: true,
      senderId: 'me',
      receiverId: 'u-alice',
    },
    {
      id: 'c2',
      name: 'Bob Builder',
      unreadCount: 0,
      lastMessage: 'Sounds good',
      recipientOnline: false,
      senderId: 'me',
      receiverId: 'u-bob',
    },
  ];

  const sampleUsers: UserResponse[] = [
    {
      id: 'u-alice',
      firstName: 'Alice',
      lastName: 'Johnson',
      email: 'alice@example.com',
      online: true,
    },
    {
      id: 'u-charlie',
      firstName: 'Charlie',
      lastName: 'Brown',
      email: 'charlie@example.com',
      online: false,
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatListComponent],
    }).compileComponents();
  });

  it('should render chat items and unread count badge', () => {
    const fixture = TestBed.createComponent(ChatListComponent);
    fixture.componentRef.setInput('chats', sampleChats);
    fixture.componentRef.setInput('users', sampleUsers);
    fixture.componentRef.setInput('currentUserId', 'me');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Alice Johnson');
    expect(el.textContent).toContain('Bob Builder');
    expect(el.querySelector('.unread-badge')?.textContent?.trim()).toBe('3');
  });

  it('should filter chats by search query', () => {
    const fixture = TestBed.createComponent(ChatListComponent);
    fixture.componentRef.setInput('chats', sampleChats);
    fixture.componentRef.setInput('currentUserId', 'me');
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = 'Bob';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('.chat-item');
    expect(items.length).toBe(1);
    expect(items[0].textContent).toContain('Bob Builder');
  });

  it('should emit userSelected when clicking a contact in new chat mode', () => {
    const fixture = TestBed.createComponent(ChatListComponent);
    fixture.componentRef.setInput('users', sampleUsers);
    fixture.componentRef.setInput('showNewChatPanel', true);
    const spy = spyOn(fixture.componentInstance.userSelected, 'emit');
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('.chat-item') as NodeListOf<HTMLButtonElement>;
    items[1].click();
    expect(spy).toHaveBeenCalledWith(sampleUsers[1]);
  });
});
