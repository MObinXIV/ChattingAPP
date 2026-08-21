package com.mobin.chat.chat;

import com.mobin.chat.common.StringResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/chats")
@RequiredArgsConstructor
@Tag(name = "Chat")
public class ChatController {
    private final ChatService chatService;

    @PostMapping
    public ResponseEntity<StringResponse> createChat(@RequestParam(name="sender-id") String senderId, @RequestParam(name = "receiver-id") String receiverId) {
       final String chatId= chatService.createChat(senderId, receiverId);
       return ResponseEntity.ok(new StringResponse(chatId));
    }

    @GetMapping
    public ResponseEntity<List<ChatResponse>> getChatsByReceiver(Authentication authentication) {

        return ResponseEntity.ok(chatService.getChatsByReceiverId(authentication));
    }
}
