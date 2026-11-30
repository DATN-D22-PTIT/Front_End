import { axiosClient } from '@/services/axiosClient';

const CHAT = '/chat';
const unwrap = (res) => res.data?.data;
const enc = encodeURIComponent;

/**
 * API Trợ lý AI (Module 4, chatbot-service qua gateway `/chat/**`).
 */
export const chatApi = {
  listConversations: () => axiosClient.get(`${CHAT}/conversations`).then(unwrap),

  createConversation: (title) =>
    axiosClient.post(`${CHAT}/conversations`, title ? { title } : {}).then(unwrap),

  getMessages: (conversationId) =>
    axiosClient.get(`${CHAT}/conversations/${enc(conversationId)}/messages`).then(unwrap),

  deleteConversation: (conversationId) =>
    axiosClient.delete(`${CHAT}/conversations/${enc(conversationId)}`).then(unwrap),

  sendMessage: (conversationId, message, locale) =>
    axiosClient
      .post(`${CHAT}/conversations/${enc(conversationId)}/messages`, { message, locale }, { timeout: 65000 })
      .then(unwrap),

  confirmAction: (conversationId, messageId) =>
    axiosClient
      .post(`${CHAT}/conversations/${enc(conversationId)}/messages/${enc(messageId)}/confirm`, {}, { timeout: 65000 })
      .then(unwrap),

  cancelAction: (conversationId, messageId) =>
    axiosClient
      .post(`${CHAT}/conversations/${enc(conversationId)}/messages/${enc(messageId)}/cancel`)
      .then(unwrap),
};
