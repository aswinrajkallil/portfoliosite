import { useSite } from '../data/useSite.js'
import {
  useState,
  useRef,
  useEffect,
} from "react";
import { sendChat } from "../services/publicApi.js";

import "./Comms.css";

function BotMessage({ text }) {
  const lines = text
    .split(/\n|•/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <ul className="bot-list">
      {lines.map((line, index) => (
        <li key={index}>
          {line.replace(/\*\*/g, "")}
        </li>
      ))}
    </ul>
  );
}

const Chatbot = () => {
  const { settings, chatConfig = {} } = useSite();
  const assistantName = chatConfig.assistantName || 'Buddhi';
  const [open, setOpen] = useState(false);

  const [input, setInput] = useState("");

  const [loading, setLoading] =
    useState(false);

  const [messages, setMessages] =
    useState([]);

  const launcher = useRef(null)
  const inputRef = useRef(null)
  const log = useRef(null)
  const pending = useRef(false)
  const close = () => {
    setOpen(false)
    launcher.current?.focus({ preventScroll: true })
  }
  useEffect(() => {
    if (open) inputRef.current?.focus({ preventScroll: true })
  }, [open])
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [messages, loading, open])
  const sendMessage = async (question = input) => {
    if (!question.trim() || pending.current) return;

    pending.current = true;
    const currentMessage = question.trim().slice(0, 500);

    const userMessage = {
      sender: "user",
      text: currentMessage,
    };

    setMessages((prev) => [
      ...prev,
      userMessage,
    ]);

    setInput("");
    setLoading(true);

    try {
      const data = await sendChat(messages, currentMessage);

      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text:
            data.reply ||
            "No response received.",
        },
      ]);
    } catch (error) {

      setMessages((prev) => [
        ...prev,
        {
          sender: "bot", error: true,
          text: error.status === 429 ? 'Chat limit reached (50 requests per 15 minutes per IP). Please try again later.' : chatConfig.errorMessage ||
            "• Sorry, something went wrong.\n• Please try again later.",
        },
      ]);
    } finally {
      pending.current = false;
      setLoading(false);
    }
  };

  if (chatConfig.enabled === false) return null
  const greeting = chatConfig.greeting || settings.chatbotGreeting
  return <>
    <button type="button" className="npc-launcher" ref={launcher} aria-expanded={open}
      aria-controls="npc" aria-label={open ? 'Close chat' : 'Ask ' + assistantName}
      onKeyDown={event => { if (open && event.key === 'Escape') close() }}
      onClick={() => open ? close() : setOpen(true)}>
      ? {assistantName.toUpperCase()} AI
    </button>
    {open && <aside id="npc" className="npc-popup" role="dialog" aria-labelledby="press-chat-title"
      onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); close() } }}>
      <header className="tw-flex tw-items-center tw-justify-between tw-gap-3">
        <div><h2 id="press-chat-title">{assistantName.toUpperCase()} · PORTFOLIO AI GUIDE</h2>{chatConfig.headerSubtitle && <span>{chatConfig.headerSubtitle}</span>}</div>
        <button type="button" aria-label="Close chat" onClick={close}>×</button>
      </header>
      <div ref={log} className="npc-log" role="log" aria-live="polite">
        {greeting && <div className="msg"><BotMessage text={greeting} /></div>}
        {messages.map((msg, index) => <div key={index} className={msg.sender === 'user' ? 'msg me' : 'msg'}
          data-error={msg.error || undefined}>
          <span className="npc-byline">{msg.sender === 'user' ? 'You' : assistantName}</span>
          {msg.sender === 'user' ? msg.text : <BotMessage text={msg.text} />}
        </div>)}
        {loading && <p role="status">THINKING<span className="blink" aria-hidden="true">...</span></p>}
      </div>
      <div className="npc-controls">
        {!messages.length && <div className="tw-flex tw-flex-wrap tw-gap-2">
          {chatConfig.suggestedQuestions?.map(question => <button aria-label={question} key={question} onClick={() => sendMessage(question)}>{question}</button>)}
        </div>}
        <form className="tw-flex tw-gap-2" onSubmit={event => { event.preventDefault(); sendMessage() }}>
          <textarea ref={inputRef} aria-label="Chat message" rows={2} maxLength={500}
            value={input} placeholder={chatConfig.inputPlaceholder || 'Ask a question…'}
            onChange={event => setInput(event.target.value)}
            onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault(); sendMessage()
            } }} />
          <button type="submit" aria-label="Send chat message" disabled={!input.trim() || loading}>SEND</button>
        </form>
      </div>
    </aside>}
  </>
}

export default Chatbot