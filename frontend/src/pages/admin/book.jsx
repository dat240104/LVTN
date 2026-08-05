import React, { useState, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import { AdminAPI } from '../../services/adminService';

const BookAutocomplete = ({ onSelectBook }) => {
  const [keyword, setKeyword] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Gọi API suggest khi từ khóa thay đổi
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (!keyword.trim()) {
        setSuggestions([]);
        setIsOpen(false);
        return;
      }
      try {
        const data = await AdminAPI.getSuggestBooks(keyword);
        setSuggestions(data || []);
        setIsOpen(true);
      } catch (error) {
        console.error('Lỗi gợi ý sách:', error);
      }
    };

    const timer = setTimeout(() => {
      fetchSuggestions();
    }, 300);

    return () => clearTimeout(timer);
  }, [keyword]);

  const handleSelect = (book) => {
    setKeyword('');
    setSuggestions([]);
    setIsOpen(false);
    if (onSelectBook) {
      onSelectBook(book); // Đưa sách được chọn ra ngoài form POS
    }
  };

  return (
    <div ref={wrapperRef} style={{ position: 'relative', width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '6px 12px' }}>
        <Search size={16} color="#64748b" style={{ marginRight: '8px', flexShrink: 0 }} />
        <input
          type="text"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setIsOpen(true);
          }}
          placeholder="Nhập tên sách để tìm kiếm nhanh..."
          style={{ border: 'none', outline: 'none', width: '100%', fontSize: '13px', background: 'transparent' }}
        />
        {keyword && (
          <button 
            type="button" 
            onClick={() => { setKeyword(''); setSuggestions([]); setIsOpen(false); }} 
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', display: 'flex', alignItems: 'center' }}
          >
            <X size={14} color="#64748b" />
          </button>
        )}
      </div>

      {/* Hiển thị Dropdown danh sách gợi ý */}
      {isOpen && suggestions.length > 0 && (
        <ul style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          background: '#fff',
          border: '1px solid #cbd5e1',
          borderRadius: '6px',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15)',
          listStyle: 'none',
          padding: 0,
          margin: '4px 0 0 0',
          maxHeight: '240px',
          overflowY: 'auto',
          zIndex: 9999
        }}>
          {suggestions.map((book) => {
            const bookId = book.id || book.sach_id;
            const bookName = book.tenSach || book.ten_sach;
            const bookPrice = Number(book.gia || 0);
            const bookImage = book.anhBia || book.anh_bia || '';

            return (
              <li
                key={bookId}
                onClick={() => handleSelect(book)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 12px',
                  cursor: 'pointer',
                  borderBottom: '1px solid #f1f5f9',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
                onMouseLeave={(e) => e.currentTarget.style.background = '#fff'}
              >
                {bookImage && (
                  <img 
                    src={bookImage} 
                    alt={bookName} 
                    style={{ width: '35px', height: '45px', objectFit: 'cover', borderRadius: '4px', border: '1px solid #eee', flexShrink: 0 }}
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                )}
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontSize: '13px', fontWeight: 500, color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {bookName}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--admin-primary, #6366f1)', fontWeight: 600 }}>
                    {bookPrice.toLocaleString()}đ
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default BookAutocomplete;