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
    public void saveMessage(MessageRequest messageRequest){
        Chat chat = chatRepository.findById(messageRequest.chatId()).orElseThrow(()-> new EntityNotFoundException("Chat not found"));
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

    public List<MessageResponse> findChatMessages(String chatId){
        return messageRepository.findMessagesByChatId(chatId)
                .stream()
                .map(mapper::toMessageResponse)
                .toList();
    }

    @Transactional
    public void setMessagesToSeen(String chatId, Authentication authentication){
        Chat chat = chatRepository.findById(chatId).orElseThrow(()-> new EntityNotFoundException("Chat not found"));
        final String recipientId = getRecipientId(chat,authentication); // get the recipient id
        messageRepository.setMessageToBeSeenByChatId(chatId,MessageState.SEEN);

        Notification notification = Notification.builder()
                .chatId(chat.getId())
                .senderId(getSenderId(chat,authentication))
                .receiverId(recipientId)
                .type(NotificationType.SEEN)
                .build();
        notificationService.sendNotification(recipientId, notification);
    }

    public void uploadMediaMessage(String chatId, MultipartFile file, Authentication authentication){
        Chat chat = chatRepository.findById(chatId).orElseThrow(()-> new EntityNotFoundException("Chat not found"));
        final String recipientId = getRecipientId(chat,authentication);
        final String senderId = getSenderId(chat,authentication);
        final String filePath = fileService.saveFile(file,senderId);
        Message message = new Message();
        message.setChat(chat);
        message.setSenderId(senderId);
        message.setReceiverId(recipientId);
        message.setType(MessageType.IMAGE);
        message.setState(MessageState.SENT);
        message.setMediaFilePath(filePath);
        messageRepository.save(message);

        Notification notification = Notification.builder()
                .type(NotificationType.IMAGE)
                .chatId(chat.getId())
                .messageType(MessageType.IMAGE)
                .senderId(senderId)
                .receiverId(recipientId)
                .media(FileUtils.readFileFromLocation(filePath))
                .build();
        notificationService.sendNotification(recipientId, notification);
    }

    private String getSenderId(Chat chat, Authentication authentication) {
        if(chat.getSender().getId().equals(authentication.getName())){
            return chat.getSender().getId();
        }
        // vise versa
        return chat.getRecipient().getId();
    }

    // a method to know who is the receiver
    private String getRecipientId(Chat chat, Authentication authentication) {
        // in case the authenticated user is the sender
        if(chat.getSender().getId().equals(authentication.getName())){
            return chat.getRecipient().getId();
        }
        // vise versa
        return chat.getSender().getId();
    }
}
