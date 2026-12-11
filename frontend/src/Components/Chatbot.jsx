import { useSite } from '../data/useSite.js'
import {
  useState,
  useRef,
  useEffect,
} from "react";
import { post } from "../lib/api.js";

import "./Chatbot.css";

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
    const currentMessage = question.trim();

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
      const data = await post("/api/chat", {
        messages: [...messages.filter(m => m.sender === 'user' || !m.error).map(m => ({
          role: m.sender === 'user' ? 'user' : 'assistant', content: m.text.slice(0, 500),
        })), { role: 'user', content: currentMessage }].slice(-10),
      });

      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text:
            data.reply ||
            "No response received.",
        },
      ]);
    } catch {

      setMessages((prev) => [
        ...prev,
        {
          sender: "bot", error: true,
          text: chatConfig.errorMessage ||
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
    <button type="button" className="press-launcher" ref={launcher} aria-expanded={open}
      aria-controls={open ? 'press-chat' : undefined} aria-label={open ? 'Close chat' : 'Ask ' + assistantName}
      onKeyDown={event => { if (open && event.key === 'Escape') close() }}
      onClick={() => open ? close() : setOpen(true)}>
      {open ? 'Close chat ×' : 'Ask ' + assistantName}
    </button>
    {open && <aside id="press-chat" className="press-chat chatbot-window" role="dialog" aria-labelledby="press-chat-title"
      onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); close() } }}>
      <header className="tw-flex tw-items-center tw-justify-between tw-gap-3">
        <div><h2 id="press-chat-title">{assistantName}</h2><span>{chatConfig.headerSubtitle || 'Portfolio Assistant'}</span></div>
        <button type="button" aria-label="Close chat" onClick={close}>Close ×</button>
      </header>
      <div ref={log} className="press-log" role="log" aria-live="polite">
        {greeting && <div className="press-reply"><BotMessage text={greeting} /></div>}
        {messages.map((msg, index) => <div key={index} className={msg.sender === 'user' ? 'press-question' : 'press-reply'}
          data-error={msg.error || undefined}>
          <span className="press-byline">{msg.sender === 'user' ? 'You' : assistantName}</span>
          {msg.sender === 'user' ? msg.text : <BotMessage text={msg.text} />}
        </div>)}
        {loading && <p role="status">Thinking…</p>}
      </div>
      <div className="press-controls">
        {!messages.length && <div className="tw-flex tw-flex-wrap tw-gap-2">
          {chatConfig.suggestedQuestions?.map(question => <button key={question} onClick={() => sendMessage(question)}>{question}</button>)}
        </div>}
        <form className="tw-flex tw-gap-2" onSubmit={event => { event.preventDefault(); sendMessage() }}>
          <textarea ref={inputRef} aria-label="Chat message" rows={2} maxLength={500}
            value={input} placeholder={chatConfig.inputPlaceholder || 'Ask a question…'}
            onChange={event => setInput(event.target.value)}
            onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault(); sendMessage()
            } }} />
          <button type="submit" disabled={!input.trim() || loading}>Send</button>
        </form>
      </div>
    </aside>}
  </>
}

export default Chatbot