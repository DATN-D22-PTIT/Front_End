import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { useAuth } from '@/hooks/useAuth';
import { chatApi } from '@/services/chatApi';
import { getErrorMessage } from '@/utils/apiError';
import { ROUTES } from '@/constants/routes';
import './ChatWidget.css';

/**
 * Khung trợ lý AI nổi ở góc dưới bên phải (Module 4).
 */
export default function ChatWidget() {
  const { t, i18n } = useTranslation('chat');
  const { user } = useAuth();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [error, setError] = useState('');
  const listEndRef = useRef(null);

  useEffect(() => {
    if (!open || !user) return;
    let cancelled = false;
    (async () => {
      try {
        const list = await chatApi.listConversations();
        if (cancelled) return;
        setConversations(list || []);
        if (list && list.length > 0) {
          setActiveId((prev) => prev || list[0].id);
        } else {
          const created = await chatApi.createConversation();
          if (cancelled) return;
          setConversations([created]);
          setActiveId(created.id);
        }
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, t('errors.loadFailed')));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, user, t]);

  useEffect(() => {
    if (!open || !user || !activeId) return;
    let cancelled = false;
    (async () => {
      try {
        const msgs = await chatApi.getMessages(activeId);
        if (!cancelled) setMessages(msgs || []);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, t('errors.loadFailed')));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, user, activeId, t]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const handleNewConversation = async () => {
    setError('');
    try {
      const created = await chatApi.createConversation();
      setConversations((prev) => [created, ...prev]);
      setActiveId(created.id);
      setMessages([]);
    } catch (err) {
      setError(getErrorMessage(err, t('errors.createFailed')));
    }
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || loading || !activeId) return;

    setError('');
    setInput('');
    setLoading(true);
    try {
      const reply = await chatApi.sendMessage(activeId, text, i18n.resolvedLanguage || i18n.language);
      setMessages((prev) => [...prev, reply.userMessage, reply.assistantMessage]);
      if (reply.conversation) {
        setConversations((prev) =>
          [reply.conversation, ...prev.filter((c) => c.id !== reply.conversation.id)],
        );
      }
    } catch (err) {
      setError(getErrorMessage(err, t('errors.sendFailed')));
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (messageId, type) => {
    if (!activeId || actionLoadingId) return;
    setError('');
    setActionLoadingId(messageId);
    try {
      const updated =
        type === 'confirm'
          ? await chatApi.confirmAction(activeId, messageId)
          : await chatApi.cancelAction(activeId, messageId);
      setMessages((prev) => prev.map((m) => (m.id === messageId ? updated : m)));
    } catch (err) {
      setError(getErrorMessage(err, t('errors.actionFailed')));
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="chat-widget-root">
      {open && (
        <section className="chat-widget-panel" aria-label={t('title')}>
          <header className="chat-widget-header">
            <div className="chat-widget-title-wrap">
              <i className="pi pi-sparkles" aria-hidden="true" />
              <span className="chat-widget-title">{t('title')}</span>
            </div>
            <div className="chat-widget-header-actions">
              {user && (
                <Button
                  icon="pi pi-plus"
                  rounded
                  text
                  size="small"
                  tooltip={t('newChat')}
                  aria-label={t('newChat')}
                  onClick={handleNewConversation}
                />
              )}
              <Button
                icon="pi pi-times"
                rounded
                text
                size="small"
                aria-label={t('close')}
                onClick={() => setOpen(false)}
              />
            </div>
          </header>

          {!user ? (
            <div className="chat-widget-guest">
              <p>{t('loginRequired')}</p>
              <Button
                label={t('loginButton')}
                icon="pi pi-sign-in"
                size="small"
                onClick={() => {
                  setOpen(false);
                  navigate(ROUTES.LOGIN);
                }}
              />
            </div>
          ) : (
            <>
              {conversations.length > 1 && (
                <div className="chat-widget-conv-bar">
                  <select
                    className="chat-widget-conv-select"
                    value={activeId || ''}
                    onChange={(e) => setActiveId(e.target.value)}
                    aria-label={t('selectConversation')}
                  >
                    {conversations.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="chat-widget-messages">
                {messages.length === 0 && (
                  <div className="chat-widget-empty">{t('welcomeHint')}</div>
                )}

                {messages.map((msg) => {
                  const isUser = msg.role === 'USER';
                  const action = msg.pendingAction;
                  return (
                    <div
                      key={msg.id}
                      className={`chat-msg ${isUser ? 'chat-msg--user' : 'chat-msg--assistant'}`}
                    >
                      <div className="chat-msg-bubble">{msg.content}</div>

                      {action && (
                        <div className="chat-action-card">
                          <div className="chat-action-card__title">
                            <span>{action.scenarioName}</span>
                            <span className={`chat-action-badge chat-action-badge--${action.status}`}>
                              {t(`actionStatus.${action.status}`, { defaultValue: action.status })}
                            </span>
                          </div>
                          <div className="chat-action-card__meta">
                            <div>
                              {t('action.region')}: {action.regionName || action.regionCode}
                            </div>
                            <div>
                              {t('action.horizon')}: {action.horizonHours}h
                            </div>
                            {action.mode && (
                              <div>
                                {t('action.mode')}: {t(`action.modes.${action.mode}`, { defaultValue: action.mode })}
                              </div>
                            )}
                            {action.modifications && (
                              <div>
                                {t('action.params')}:{' '}
                                {Object.entries(action.modifications)
                                  .map(([k, v]) => `${k}: ${v}`)
                                  .join(', ')}
                              </div>
                            )}
                          </div>

                          {action.status === 'PENDING' && (
                            <div className="chat-action-card__buttons">
                              <Button
                                label={t('action.confirm')}
                                icon="pi pi-play"
                                size="small"
                                loading={actionLoadingId === msg.id}
                                onClick={() => handleAction(msg.id, 'confirm')}
                              />
                              <Button
                                label={t('action.cancel')}
                                icon="pi pi-times"
                                size="small"
                                severity="secondary"
                                outlined
                                disabled={actionLoadingId === msg.id}
                                onClick={() => handleAction(msg.id, 'cancel')}
                              />
                            </div>
                          )}

                          {action.sessionId && (
                            <div className="chat-action-card__link">
                              <Button
                                label={t('action.openSimulation')}
                                icon="pi pi-external-link"
                                size="small"
                                link
                                onClick={() => {
                                  setOpen(false);
                                  navigate(ROUTES.SIMULATION);
                                }}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {loading && <div className="chat-widget-typing">{t('thinking')}</div>}
                <div ref={listEndRef} />
              </div>

              {error && <div className="chat-widget-error">{error}</div>}

              <form className="chat-widget-input-row" onSubmit={handleSend}>
                <InputText
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t('placeholder')}
                  className="chat-widget-input"
                  disabled={loading}
                />
                <Button
                  type="submit"
                  icon="pi pi-send"
                  size="small"
                  disabled={loading || !input.trim()}
                  aria-label={t('send')}
                />
              </form>
            </>
          )}
        </section>
      )}

      <Button
        icon={open ? 'pi pi-chevron-down' : 'pi pi-comments'}
        rounded
        className="chat-widget-fab"
        aria-label={t('toggle')}
        onClick={() => setOpen((v) => !v)}
      />
    </div>
  );
}
