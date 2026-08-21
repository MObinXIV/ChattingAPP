package com.mobin.chat.message;

import jakarta.validation.constraints.NotEmpty;

public record MessageRequest(
        @NotEmpty(message = "U can't send an empty message")
         String content,
         String senderId,
         String receiverId,
         MessageType type,
         String chatId

) {
}
