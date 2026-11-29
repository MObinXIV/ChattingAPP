package com.mobin.chat.message;

import com.mobin.chat.chat.Chat;
import com.mobin.chat.chat.ChatRepository;
import com.mobin.chat.file.FileService;
import com.mobin.chat.file.FileUtils;
import com.mobin.chat.notification.Notification;
import com.mobin.chat.notification.NotificationService;
import com.mobin.chat.notification.NotificationType;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MessageService {
    private final MessageRepository messageRepository;
    private final ChatRepository chatRepository;
    private final MessageMapper mapper;
    private final FileService fileService;
    private final NotificationService notificationService;

    public void saveMessage(MessageRequest messageRequest) {
        Chat chat = chatRepository.findById(messageRequest.chatId())
                .orElseThrow(() -> new EntityNotFoundException("Chat not found"));
        Message message = new Message();
        message.setContent(messageRequest.content());
        message.setChat(chat);
        message.setSenderId(messageRequest.senderId());
        message.setReceiverId(messageRequest.receiverId());
        message.setType(messageRequest.type());
        message.setState(MessageState.SENT);
        messageRepository.save(message);

        Notification notification = Notification.builder()
                .chatId(chat.getId())
                .messageType(messageRequest.type())
                .content(messageRequest.content())
                .senderId(messageRequest.senderId())
                .receiverId(messageRequest.receiverId())
                .type(NotificationType.MESSAGE)
                .chatName(chat.getChatName(message.getSenderId()))
                .build();
        notificationService.sendNotification(message.getReceiverId(), notification);
    }

    public List<MessageResponse> findChatMessages(String chatId) {
        return messageRepository.findMessagesByChatId(chatId)
                .stream()
                .map(mapper::toMessageResponse)
                .toList();
    }

    @Transactional
    public void setMessagesToSeen(String chatId, Authentication authentication) {
        Chat chat = chatRepository.findById(chatId)
                .orElseThrow(() -> new EntityNotFoundException("Chat not found"));
        final String currentUserId = getSenderId(chat, authentication);
        final String recipientId = getRecipientId(chat, authentication);
        messageRepository.setMessageToBeSeenByChatId(chatId, currentUserId, MessageState.SEEN);

        Notification notification = Notification.builder()
                .chatId(chat.getId())
                .senderId(currentUserId)
                .receiverId(recipientId)
                .type(NotificationType.SEEN)
                .build();
        notificationService.sendNotification(recipientId, notification);
    }

    public void uploadMediaMessage(String chatId, MultipartFile file, Authentication authentication) {
        Chat chat = chatRepository.findById(chatId)
                .orElseThrow(() -> new EntityNotFoundException("Chat not found"));
        final String recipientId = getRecipientId(chat, authentication);
        final String senderId = getSenderId(chat, authentication);
        final String filePath = fileService.saveFile(file, senderId);
        final MessageType messageType = resolveMediaMessageType(file.getContentType());
        final NotificationType notificationType = resolveNotificationType(messageType);

        Message message = new Message();
        message.setChat(chat);
        message.setSenderId(senderId);
        message.setReceiverId(recipientId);
        message.setType(messageType);
        message.setState(MessageState.SENT);
        message.setMediaFilePath(filePath);
        messageRepository.save(message);

        Notification notification = Notification.builder()
                .type(notificationType)
                .chatId(chat.getId())
                .chatName(chat.getChatName(senderId))
                .messageType(messageType)
                .senderId(senderId)
                .receiverId(recipientId)
                .media(FileUtils.readFileFromLocation(filePath))
                .build();
        notificationService.sendNotification(recipientId, notification);
    }

    @Transactional
    public void updateMessage(Long messageId, MessageRequest request, Authentication authentication) {
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new EntityNotFoundException("Message not found"));
        if (!message.getSenderId().equals(authentication.getName())) {
            throw new AccessDeniedException("Cannot edit someone else's message");
        }
        if (message.getType() != MessageType.TEXT) {
            throw new IllegalStateException("Only text messages can be edited");
        }
        message.setContent(request.content());
        message.setEdited(true);
        messageRepository.save(message);
    }

    @Transactional
    public void deleteMessage(Long messageId, Authentication authentication) {
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new EntityNotFoundException("Message not found"));
        if (!message.getSenderId().equals(authentication.getName())) {
            throw new AccessDeniedException("Cannot delete someone else's message");
        }
        messageRepository.delete(message);
    }

    private MessageType resolveMediaMessageType(String contentType) {
        if (contentType != null) {
            if (contentType.startsWith("video/")) return MessageType.VIDEO;
            if (contentType.startsWith("audio/")) return MessageType.AUDIO;
        }
        return MessageType.IMAGE;
    }

    private NotificationType resolveNotificationType(MessageType messageType) {
        return switch (messageType) {
            case VIDEO -> NotificationType.VIDEO;
            case AUDIO -> NotificationType.AUDIO;
            case IMAGE, TEXT -> NotificationType.IMAGE;
        };
    }

    private String getSenderId(Chat chat, Authentication authentication) {
        if (chat.getSender().getId().equals(authentication.getName())) {
            return chat.getSender().getId();
        }
        return chat.getRecipient().getId();
    }

    private String getRecipientId(Chat chat, Authentication authentication) {
        if (chat.getSender().getId().equals(authentication.getName())) {
            return chat.getRecipient().getId();
        }
        return chat.getSender().getId();
    }
}
