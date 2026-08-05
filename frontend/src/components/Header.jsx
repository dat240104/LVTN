import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { bookAPI } from '../services/userService';
import {
  Search, ShoppingCart, User, LogOut,
  Package, ChevronDown, Menu, X, BookOpen,
} from 'lucide-react';

const Header = () => {
  const { user, logout } = useAuth();
  const { cartCount }    = useCart();
  const navigate         = useNavigate();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen,   setMobileOpen]   = useState(false);
  const [searchVal,    setSearchVal]    = useState('');
  const [scrolled,     setScrolled]     = useState(false);
  
  // State phục vụ cho gợi ý từ khóa (Suggest)
  const [suggestions, setSuggestions]   = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  
  const dropdownRef = useRef(null);
  const searchRef   = useRef(null);

  // 1. Logic ẩn dropdown khi click ra ngoài
  useEffect(() => {
    const h = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target))
        setDropdownOpen(false);
      
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  // 2. Hiệu ứng scroll header
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // 3. Logic gọi API Gợi ý (Suggest) Realtime ngay lập tức khi gõ
  useEffect(() => {
    const trimmedVal = searchVal.trim();

    if (trimmedVal.length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        console.log('🔄 Đang gọi API suggest cho từ khóa:', trimmedVal);
        const res = await bookAPI.suggest(trimmedVal);
        
        let list = [];
        const data = res.data || res;

        if (Array.isArray(data)) {
          list = data;
        } else if (data && Array.isArray(data.data)) {
          list = data.data;
        } else if (data && Array.isArray(data.result)) {
          list = data.result;
        }

        if (list.length > 0) {
          setSuggestions(list);
          setShowDropdown(true);
        } else {
          setSuggestions([]);
          setShowDropdown(false);
        }
      } catch (err) {
        console.error('❌ Lỗi gọi API gợi ý:', err);
        setSuggestions([]);
        setShowDropdown(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [searchVal]);

  const handleLogout  = () => { logout(); setDropdownOpen(false); navigate('/login'); };
  
  const handleSearch  = (e) => {
    e.preventDefault();
    if (searchVal.trim()) {
      setShowDropdown(false);
      navigate(`/category?search=${encodeURIComponent(searchVal.trim())}`);
      setMobileOpen(false);
    }
  };

  const handleSelectSuggestion = (item) => {
    setSearchVal(item);
    setShowDropdown(false);
    navigate(`/category?search=${encodeURIComponent(item)}`);
  };

  const getInits = (n) => (n ? n.charAt(0).toUpperCase() : 'U');
  const closeM   = () => setMobileOpen(false);

  return (
    <header className={`hd4-root${scrolled ? ' hd4-shadow' : ''}`}>

      {/* ══════════ MAIN BAR ══════════ */}
      <div className="hd4-bar">
        <div className="hd4-inner">

          {/* Mobile hamburger */}
          <button className="hd4-hamburger" onClick={() => setMobileOpen(p => !p)} aria-label="Menu">
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          {/* LOGO */}
          <Link to="/" className="hd4-logo" onClick={closeM}>
            <div className="hd4-logo-ico">
              <BookOpen size={20} strokeWidth={2.5} />
            </div>
            <div className="hd4-logo-txt">
              <span className="hd4-logo-brand">BookOne</span>
              <span className="hd4-logo-tag">Thế giới sách</span>
            </div>
          </Link>

          {/* DESKTOP NAV */}
          <nav className="hd4-nav">
            <Link to="/"        className="hd4-nav-a">Trang chủ</Link>
            <Link to="/about"   className="hd4-nav-a">Về chúng tôi</Link>
            <Link to="/category" className="hd4-nav-a">Sản phẩm</Link>
            <Link to="/contact" className="hd4-nav-a">Liên hệ</Link>
          </nav>

          {/* SEARCH – desktop (Tích hợp Popup gợi ý kiểu Fahasa Realtime) */}
          <div className="relative" ref={searchRef}>
            <form className="hd4-search" onSubmit={handleSearch}>
              <Search size={16} className="hd4-search-ico" />
              <input
                id="header-search"
                type="text"
                placeholder="Tìm sách, tác giả, thể loại..."
                value={searchVal}
                onChange={e => setSearchVal(e.target.value)}
                onFocus={() => { if(searchVal.trim().length > 0) setShowDropdown(true); }}
                autoComplete="off"
                className="hd4-search-inp"
              />
              {searchVal && (
                <button
                  type="button"
                  className="hd4-search-clear"
                  onClick={() => { setSearchVal(''); setShowDropdown(false); }}
                ><X size={13} /></button>
              )}
            </form>

            {/* POPUP GỢI Ý PHONG CÁCH FAHASA */}
            {showDropdown && searchVal.trim().length > 0 && (
              <div className="fixed z-[999999] bg-white border border-gray-200 rounded-xl shadow-2xl overflow-hidden"
                style={{
                  width: searchRef.current ? Math.max(searchRef.current.offsetWidth, 550) : '550px',
                  top: searchRef.current ? searchRef.current.getBoundingClientRect().bottom + window.scrollY + 6 : '60px',
                  left: searchRef.current ? searchRef.current.getBoundingClientRect().left + window.scrollX : 'auto',
                }}
              >
                {/* Tiêu đề banner nhỏ trong popup */}
                <div className="bg-red-500 text-white px-4 py-2.5 font-medium text-sm flex items-center justify-between">
                  <span>🔥 Từ khóa hot & Gợi ý tìm kiếm</span>
                  <span className="text-xs opacity-90">{suggestions.length} kết quả</span>
                </div>

                {/* Danh sách kết quả gợi ý */}
                <div className="max-h-80 overflow-y-auto p-2 bg-white">
                  {suggestions.length > 0 ? (
                    suggestions.map((item, index) => (
                      <div 
                        key={index}
                        // Truyền chính xác tên sách vào hàm handleSelectSuggestion
                        onClick={() => handleSelectSuggestion(item.ten_sach)}
                        className="px-4 py-3 hover:bg-red-50 cursor-pointer text-sm text-gray-800 border-b border-gray-100 last:border-none flex items-center justify-between transition-colors rounded-lg group"
                      >
                        <div className="flex items-center gap-3 flex-1 pr-2">
                          <span className="w-9 h-9 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-xs shrink-0 group-hover:bg-red-500 group-hover:text-white transition-colors">
                            📖
                          </span>
                          <div className="flex flex-col">
                            {/* Render đúng tên sách (chuỗi) */}
                            <span className="font-semibold text-gray-900 group-hover:text-red-600">
                              {item.ten_sach}
                            </span>
                            {/* Render Tác giả và Thể loại phụ đề an toàn */}
                            <span className="text-xs text-gray-500 mt-0.5">
                              {item.tac_gia && <span>Tác giả: <strong className="text-gray-700">{item.tac_gia}</strong></span>}
                              {item.tac_gia && item.the_loai && <span className="mx-1.5">•</span>}
                              {item.the_loai && <span>Thể loại: <strong className="text-gray-700">{item.the_loai}</strong></span>}
                            </span>
                          </div>
                        </div>
                        <span className="text-xs text-gray-400 group-hover:text-red-500 shrink-0">Xem ngay →</span>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-center text-gray-400 text-sm">
                      Không tìm thấy kết quả phù hợp với "{searchVal}"
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT ACTIONS */}
          <div className="hd4-right">

            {/* Giỏ hàng */}
            <Link to="/cart" className="hd4-icon-btn" aria-label="Giỏ hàng" id="cart-btn">
              <ShoppingCart size={21} />
              {cartCount > 0 && <span className="hd4-badge">{cartCount}</span>}
            </Link>

            {/* Auth */}
            {user ? (
              <div className="hd4-av-wrap" ref={dropdownRef}>
                <button
                  className="hd4-av-btn"
                  onClick={() => setDropdownOpen(p => !p)}
                  id="avatar-trigger"
                >
                  <div className="hd4-av-circle">{getInits(user.ten_khach_hang)}</div>
                  <span className="hd4-av-name">{user.ten_khach_hang}</span>
                  <ChevronDown
                    size={13}
                    style={{ color: '#6b7280', transition: 'transform .2s',
                      transform: dropdownOpen ? 'rotate(180deg)' : 'none' }}
                  />
                </button>

                {dropdownOpen && (
                  <div className="hd4-dd">
                    <div className="hd4-dd-info">
                      <div className="hd4-dd-av">{getInits(user.ten_khach_hang)}</div>
                      <div>
                        <div className="hd4-dd-uname">{user.ten_khach_hang}</div>
                        <div className="hd4-dd-email">{user.email}</div>
                      </div>
                    </div>
                    <div className="hd4-dd-line" />
                    <Link to="/profile" className="hd4-dd-item" onClick={() => setDropdownOpen(false)} id="profile-link">
                      <User size={15} /> Thông tin cá nhân
                    </Link>
                    <Link to="/orders" className="hd4-dd-item" onClick={() => setDropdownOpen(false)} id="orders-link">
                      <Package size={15} /> Đơn hàng của tôi
                    </Link>
                    <div className="hd4-dd-line" />
                    <button className="hd4-dd-item hd4-dd-logout" onClick={handleLogout} id="logout-btn">
                      <LogOut size={15} /> Đăng xuất
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="hd4-login-btn" id="login-btn">
                <User size={17} />
                <span>Đăng nhập</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* ══════════ MOBILE MENU ══════════ */}
      <div className={`hd4-mob${mobileOpen ? ' open' : ''}`}>
        <div className="hd4-mob-search-wrap">
          <form className="hd4-mob-search" onSubmit={handleSearch}>
            <Search size={15} className="hd4-mob-search-ico" />
            <input
              type="text"
              placeholder="Tìm kiếm sách..."
              className="hd4-mob-search-inp"
              value={searchVal}
              onChange={e => setSearchVal(e.target.value)}
              autoComplete="off"
            />
          </form>
        </div>

        <nav className="hd4-mob-nav">
          <Link to="/"        className="hd4-mob-a" onClick={closeM}>Trang chủ</Link>
          <Link to="/category" className="hd4-mob-a" onClick={closeM}>Sản phẩm</Link>
          <Link to="/about"   className="hd4-mob-a" onClick={closeM}>Về chúng tôi</Link>
          <Link to="/contact" className="hd4-mob-a" onClick={closeM}>Liên hệ</Link>
          {user && <>
            <Link to="/profile" className="hd4-mob-a" onClick={closeM}>Tài khoản</Link>
            <Link to="/orders"  className="hd4-mob-a" onClick={closeM}>Đơn hàng</Link>
            <button className="hd4-mob-a hd4-mob-logout" onClick={() => { handleLogout(); closeM(); }}>
              Đăng xuất
            </button>
          </>}
          {!user && (
            <Link to="/login" className="hd4-mob-a hd4-mob-login" onClick={closeM}>Đăng nhập</Link>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;