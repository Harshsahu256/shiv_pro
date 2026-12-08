/**
 * Chat Service
 * Manages shared WhatsApp group-style chat messages, persists them to disk,
 * applies calculations to the shared digit board, and broadcasts real-time events.
 */
import { config } from '../config/env.js';
import { readJsonFile, writeJsonFile } from '../config/database.js';
import { ChatMessage, SendMessagePayload } from '../models/chat.model.js';
import { AuthUser } from '../models/user.model.js';
import { DraftService } from './draft.service.js';
import { SSEService } from './sse.service.js';

export class ChatService {
  /**
   * Read all chat messages from persistent storage
   */
  static getMessages(): ChatMessage[] {
    return readJsonFile<ChatMessage[]>(config.chatFile, []);
  }

  /**
   * Save chat messages to persistent storage
   */
  private static saveMessages(messages: ChatMessage[]): void {
    writeJsonFile(config.chatFile, messages);
  }

  /**
   * Send a chat message or calculation entry from an authenticated user
   */
  static sendMessage(user: AuthUser, payload: SendMessagePayload): {
    message: ChatMessage;
    draft: any;
  } {
    const messages = this.getMessages();
    const now = Date.now();
    const msgId = (payload.id && payload.id.trim()) || `msg-${now}-${Math.random().toString(36).substring(2, 8)}`;

    // Idempotency check: if message with this ID or identical content was processed in the last 2 seconds, return it
    const existingMsg = messages.find((m) => {
      if (payload.id && m.id === payload.id) return true;
      if (m.userId === user.id && m.rawText === payload.rawText && Math.abs(now - m.timestamp) < 2000) {
        return true;
      }
      return false;
    });

    if (existingMsg) {
      return {
        message: existingMsg,
        draft: DraftService.getDraft(),
      };
    }

    const currentDraft = DraftService.getDraft();

    // Snapshot current digit totals before applying entry
    const previousTotals: Record<number, number> = {};
    currentDraft.digits.forEach((d) => {
      previousTotals[d.digit] = d.total;
    });

    const isCalculation = payload.type === 'calculation' || (payload.digits && payload.digits.length > 0);


    let updatedDraft = currentDraft;

    if (isCalculation) {
      // Calculate deltas for each digit 0-9
      const digitDeltas: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
      const newEntriesMap: Record<number, { id: string; amount: number; addedAt: number }[]> = {
        0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 8: [], 9: [],
      };

      if (payload.lineDetails && payload.lineDetails.length > 0) {
        payload.lineDetails.forEach((line, lineIdx) => {
          const countMap: Record<number, number> = {};
          line.digits.forEach((d) => {
            countMap[d] = (countMap[d] || 0) + 1;
          });

          for (let d = 0; d <= 9; d++) {
            const count = countMap[d] || 0;
            if (count > 0) {
              const delta = line.amount * count;
              digitDeltas[d] += delta;
              for (let i = 0; i < count; i++) {
                newEntriesMap[d].push({
                  id: `entry-${msgId}-${d}-${lineIdx}-${i}`,
                  amount: line.amount,
                  addedAt: now,
                });
              }
            }
          }
        });
      } else if (payload.digits && payload.digits.length > 0 && payload.amountPerDigit !== undefined) {
        const amt = payload.amountPerDigit;
        payload.digits.forEach((d, i) => {
          digitDeltas[d] = (digitDeltas[d] || 0) + amt;
          newEntriesMap[d].push({
            id: `entry-${msgId}-${d}-${i}`,
            amount: amt,
            addedAt: now,
          });
        });
      }

      // Update shared draft board
      const updatedDigits = currentDraft.digits.map((item) => {
        const delta = digitDeltas[item.digit] || 0;
        const entriesToAdd = newEntriesMap[item.digit] || [];
        const newTotal = Math.max(0, item.total + delta);
        return {
          ...item,
          total: newTotal,
          entries: [...item.entries, ...entriesToAdd],
        };
      });

      updatedDraft = DraftService.saveDraft({
        digits: updatedDigits,
      });
    }

    const newMessage: ChatMessage = {
      id: msgId,
      userId: user.id,
      userName: user.name,
      userColor: user.color,
      userAvatar: user.avatar,
      rawText: payload.rawText,
      type: isCalculation ? 'calculation' : 'chat',
      digits: payload.digits || [],
      amountPerDigit: payload.amountPerDigit || 0,
      totalAmount: payload.totalAmount || 0,
      timestamp: now,
      previousTotals: isCalculation ? previousTotals : undefined,
      lineDetails: payload.lineDetails,
    };

    messages.push(newMessage);
    this.saveMessages(messages);

    // Broadcast instant real-time event to all connected clients
    SSEService.broadcast('chat:message', {
      message: newMessage,
      draft: updatedDraft,
    });

    return {
      message: newMessage,
      draft: updatedDraft,
    };
  }

  /**
   * Undo the last message / entry
   */
  static undoLast(user: AuthUser): { success: boolean; draft?: any; removedMessageId?: string } {
    const messages = this.getMessages();
    if (messages.length === 0) {
      return { success: false };
    }

    const lastMsg = messages.pop()!;
    this.saveMessages(messages);

    let updatedDraft = DraftService.getDraft();

    if (lastMsg.type === 'calculation' && lastMsg.previousTotals) {
      // Restore previous totals atomically
      const currentDigits = updatedDraft.digits;
      const restoredDigits = currentDigits.map((item) => {
        const prevTotal = lastMsg.previousTotals?.[item.digit];
        const restoredTotal = prevTotal !== undefined ? prevTotal : item.total;
        const filteredEntries = item.entries.filter((e) => !e.id.includes(lastMsg.id));
        return {
          ...item,
          total: restoredTotal,
          entries: filteredEntries,
        };
      });

      updatedDraft = DraftService.saveDraft({
        digits: restoredDigits,
      });
    }

    // Broadcast undo event
    SSEService.broadcast('chat:undo', {
      undoneBy: user.name,
      removedMessageId: lastMsg.id,
      draft: updatedDraft,
    });

    return {
      success: true,
      draft: updatedDraft,
      removedMessageId: lastMsg.id,
    };
  }

  /**
   * Delete a specific chat message by ID with ownership verification and calculation reversal
   */
  static deleteMessage(user: AuthUser, messageId: string): {
    success: boolean;
    error?: string;
    draft?: any;
    removedMessageId?: string;
  } {
    const messages = this.getMessages();
    const msgIdx = messages.findIndex((m) => m.id === messageId);
    if (msgIdx === -1) {
      return { success: false, error: 'Message not found' };
    }

    const targetMsg = messages[msgIdx];

    // Verify ownership: only the user who sent the message can delete it
    if (targetMsg.userId !== user.id) {
      return { success: false, error: 'Unauthorized: You can only delete your own messages' };
    }

    messages.splice(msgIdx, 1);
    this.saveMessages(messages);

    let updatedDraft = DraftService.getDraft();

    if (targetMsg.type === 'calculation') {
      const currentDigits = updatedDraft.digits;
      const restoredDigits = currentDigits.map((item) => {
        const filteredEntries = item.entries.filter((e) => !e.id.includes(targetMsg.id));
        const newTotal = filteredEntries.reduce((sum, e) => sum + e.amount, 0);
        return {
          ...item,
          total: Math.max(0, newTotal),
          entries: filteredEntries,
        };
      });

      updatedDraft = DraftService.saveDraft({
        digits: restoredDigits,
      });
    }

    // Broadcast delete event
    SSEService.broadcast('chat:delete', {
      removedMessageId: targetMsg.id,
      deletedBy: user.name,
      draft: updatedDraft,
    });

    return {
      success: true,
      draft: updatedDraft,
      removedMessageId: targetMsg.id,
    };
  }

  /**
   * Reset / clear chat history
   */
  static clearChat(reason?: string): void {
    writeJsonFile(config.chatFile, []);
    SSEService.broadcast('chat:clear', {
      reason: reason || 'Chat history cleared for new round',
      timestamp: Date.now(),
    });
  }
}

