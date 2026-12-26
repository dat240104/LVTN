import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, X, Send } from 'lucide-react';
import { recommendationAPI } from '../services/userService';
import { getImageUrl } from '../utils';

const QUICK_PROMPTS = [
  'Sách tâm lý chữa lành, nhẹ nhàng',
  'Sách lập trình dễ hiểu cho người mới',
  'Sách kinh doanh, kỹ năng ngắn gọn',
];

const fmtPrice = (n) => new Intl.NumberFormat('vi-VN').format(Number(n || 0));

const ChatBotWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Chào bạn! Hãy mô tả thể loại, chủ đề hoặc cảm giác cuốn sách bạn muốn đọc để mình tìm gợi ý phù hợp nhé.',
      books: [],
    },
  ]);

  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendPrompt = async (rawText) => {
    const prompt = String(rawText || '').trim();
    if (!prompt || loading) return;

    const historyPayload = messages.slice(-6).map((m) => ({
      sender: m.sender,
      text: m.text,
    }));

    setInput('');
    setMessages((prev) => [...prev, { sender: 'user', text: prompt, books: [] }]);
    setLoading(true);

    try {
      const res = await recommendationAPI.getRecommendations(prompt, historyPayload);
      const data = res?.data ?? res;

      if (data?.success) {
        setMessages((prev) => [
          ...prev,
          {
            sender: 'bot',
            text: data.reply || 'Dưới đây là các cuốn sách phù hợp với mô tả của bạn:',
            books: Array.isArray(data.books) ? data.books : [],
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            sender: 'bot',
            text: data?.message || 'Mình chưa tìm được gợi ý phù hợp, bạn thử mô tả rõ hơn nhé.',
            books: [],
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: 'Không kết nối được tới máy chủ gợi ý. Bạn kiểm tra lại backend hoặc thử lại sau nhé.',
          books: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendPrompt(input);
  };

  return (
    <div style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 9999 }}>
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          title="Tìm sách bằng AI"
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
            boxShadow: '0 6px 18px rgba(37, 99, 235, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Sparkles size={24} />
        </button>
      ) : (
        <div
          style={{
            width: '370px',
            maxWidth: 'calc(100vw - 32px)',
            height: '520px',
            maxHeight: 'calc(100vh - 100px)',
            background: '#fff',
            borderRadius: '16px',
            boxShadow: '0 10px 30px rgba(15, 23, 42, 0.18)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            border: '1px solid #e2e8f0',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '14px 16px',
              background: '#2563eb',
              color: '#fff',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '14px' }}>
              <Sparkles size={18} />
              <span>Gợi ý sách theo mô tả</span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: 0 }}
            >
              <X size={20} />
            </button>
          </div>

          {/* Quick Prompts */}
          <div
            style={{
              padding: '8px 12px',
              display: 'flex',
              gap: '6px',
              flexWrap: 'wrap',
              borderBottom: '1px solid #f1f5f9',
              background: '#fff',
            }}
          >
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => sendPrompt(q)}
                style={{
                  fontSize: '11px',
                  padding: '4px 9px',
                  borderRadius: '999px',
                  border: '1px solid #dbeafe',
                  background: '#eff6ff',
                  color: '#1d4ed8',
                  cursor: 'pointer',
                }}
              >
                {q}
              </button>
            ))}
          </div>

          {/* Messages Body */}
          <div
            style={{
              flex: 1,
              padding: '14px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              background: '#f8fafc',
            }}
          >
            {messages.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '88%',
                }}
              >
                <div
                  style={{
                    padding: '10px 13px',
                    borderRadius: '12px',
                    fontSize: '13px',
                    lineHeight: 1.45,
                    whiteSpace: 'pre-line',
                    background: msg.sender === 'user' ? '#2563eb' : '#fff',
                    color: msg.sender === 'user' ? '#fff' : '#1e293b',
                    border: msg.sender === 'bot' ? '1px solid #e2e8f0' : 'none',
                  }}
                >
                  {msg.text}
                </div>

                {/* Render Danh Sách Sách Gợi Ý */}
                {Array.isArray(msg.books) && msg.books.length > 0 && (
                  <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {msg.books.map((book) => {
                      const bookId = book.sach_id ?? book.id;
                      const rawImg = book.hinh_anh || book.anh_bia || book.hinh;
                      const imgSrc = rawImg ? getImageUrl(rawImg) : null;
                      
                      const authorName =
                        book.tac_gia?.ten_tac_gia ||
                        book.tac_gia?.ten ||
                        (Array.isArray(book.tac_gia)
                          ? book.tac_gia.map((t) => t.ten_tac_gia || t.ten).filter(Boolean).join(', ')
                          : '') ||
                        '';

                      return (
                        <Link
                          key={bookId}
                          to={`/product/${bookId}`}
                          onClick={() => setIsOpen(false)}
                          style={{
                            textDecoration: 'none',
                            color: 'inherit',
                            background: '#fff',
                            padding: '8px 10px',
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            display: 'flex',
                            gap: '10px',
                            alignItems: 'center',
                            transition: 'all 0.15s ease-in-out',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = '#2563eb';
                            e.currentTarget.style.transform = 'translateY(-1px)';
                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(37, 99, 235, 0.12)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = '#e2e8f0';
                            e.currentTarget.style.transform = 'none';
                            e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.03)';
                          }}
                        >
                          <img
                            src={imgSrc || 'https://via.placeholder.com/100x140?text=Book'}
                            alt={book.ten_sach || 'Sách'}
                            onError={(e) => {
                              e.currentTarget.src = 'https://via.placeholder.com/100x140?text=Book';
                            }}
                            style={{
                              width: '40px',
                              height: '54px',
                              objectFit: 'cover',
                              borderRadius: '6px',
                              flexShrink: 0,
                              background: '#f1f5f9',
                            }}
                          />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div
                              style={{
                                fontWeight: 600,
                                fontSize: '13px',
                                color: '#0f172a',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                              title={book.ten_sach}
                            >
                              {book.ten_sach}
                            </div>
                            {authorName && (
                              <div
                                style={{
                                  fontSize: '11px',
                                  color: '#64748b',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  marginTop: '1px',
                                }}
                              >
                                {authorName}
                              </div>
                            )}
                            <div style={{ fontSize: '12px', color: '#2563eb', fontWeight: 600, marginTop: '2px' }}>
                              {fmtPrice(book.gia ?? book.gia_ban)}đ
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div style={{ fontSize: '12px', color: '#64748b', fontStyle: 'italic' }}>
                Đang tìm cuốn sách phù hợp với mô tả của bạn...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Form Input */}
          <form
            onSubmit={handleSubmit}
            style={{
              padding: '10px 12px',
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              gap: '8px',
              background: '#fff',
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ví dụ: sách tâm lý nhẹ nhàng, giá dưới 150k..."
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: '20px',
                border: '1px solid #cbd5e1',
                fontSize: '13px',
                outline: 'none',
              }}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                border: 'none',
                background: loading || !input.trim() ? '#94a3b8' : '#2563eb',
                color: '#fff',
                cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default ChatBotWidget;