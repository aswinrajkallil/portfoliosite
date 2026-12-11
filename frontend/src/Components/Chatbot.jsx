import { useSite } from '../data/useSite.js'
import {
  useState,
  useRef,
  useEffect,
} from "react";
import { post } from "../lib/api.js";
import {
  FaRobot,
  FaTimes,
  FaPaperPlane,
} from "react-icons/fa";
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

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  const sendMessage = async (question = input) => {
    if (!question.trim() || loading) return;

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
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (
      e.key === "Enter" &&
      !e.shiftKey
    ) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (chatConfig.enabled === false) return null;
  return (
    <>
      <button
        className="chatbot-toggle" aria-label={`Toggle ${assistantName} chat`} aria-expanded={open}
        onClick={() =>
          setOpen(!open)
        }
      >
        {open ? (
          <FaTimes />
        ) : (
          <FaRobot />
        )}
      </button>

      {open && (
        <div className="chatbot-window">
          <div className="chatbot-header">
            <h4>{assistantName}</h4>
            <span>
              {chatConfig.headerSubtitle || 'Portfolio Assistant'}
            </span>
          </div>

          <div className="chatbot-messages">
            {[{ sender: "bot", text: chatConfig.greeting || settings.chatbotGreeting }, ...messages].map(
              (msg, index) => (
                <div
                  key={index}
                  className={
                    msg.sender ===
                    "user"
                      ? "user-message"
                      : "bot-message"
                  }
                >
                  {msg.sender ===
                  "bot" ? (
                    <BotMessage
                      text={msg.text}
                    />
                  ) : (
                    msg.text
                  )}
                </div>
              )
            )}

            {!messages.length && chatConfig.suggestedQuestions?.map((question, index) => (
              <button type="button" className="chatbot-question" key={index} onClick={() => sendMessage(question)}>{question}</button>
            ))}
            {loading && (
              <div className="bot-message">
                <div className="typing">
                  Thinking...
                </div>
              </div>
            )}

            <div
              ref={messagesEndRef}
            />
          </div>

          <div className="chatbot-input">
            <input
              type="text"
              aria-label="Chat message" maxLength={500} placeholder={chatConfig.inputPlaceholder || "Ask about Aswin..."}
              value={input}
              disabled={loading}
              onChange={(e) =>
                setInput(
                  e.target.value
                )
              }
              onKeyDown={
                handleKeyDown
              }
            />

            <button
              aria-label="Send message" onClick={() => sendMessage()}
              disabled={
                loading
              }
            >
              <FaPaperPlane />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default Chatbot;
