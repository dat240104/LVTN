// src/pages/Cart/Cart.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { cartAPI } from '../../services/userService';
import {
  ShoppingCart, Trash2, Plus, Minus,
  BookOpen, Loader
} from 'lucide-react';
import '../../styles/design-system.css';
import { getImageUrl } from '../../utils';
import './Cart.css';

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n || 0) + 'đ';

/* ── Skeleton row ── */
const SkRow = () => (
  <div className="crt-row">
    <div className="ds-sk cart-sk-img" />
    <div className="cart-sk-meta">
      <div className="ds-sk cart-sk-line-1" />
      <div className="ds-sk cart-sk-line-2" />
    </div>
    <div className="ds-sk cart-sk-price" />
    <div className="ds-sk cart-sk-qty" />
    <div className="ds-sk cart-sk-total" />
    <div className="ds-sk cart-sk-del" />
  </div>
);

/* ── Empty state ── */
const Empty = ({ title, sub, action }) => (
  <div className="crt-empty">
    <ShoppingCart size={54} className="cart-empty-icon" />
    <h2 className="crt-empty-title">{title}</h2>
    <p className="crt-empty-sub">{sub}</p>
    {action}
  </div>
);

const Cart = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { cartItems, loadingCart, cartCount, setCartItems } = useCart();
  const [updating, setUpdating] = useState(null);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    console.log('>>> [DEBUG GIỎ HÀNG] Danh sách cartItems thay đổi:', cartItems);
  }, [cartItems]);

  // Lấy đơn giá thực tế sau khi giảm từ backend (item.don_gia)
  const getFilteredItemPrice = (item) => {
      const originalPrice = Number(item.sach?.gia) || Number(item.don_gia) || 0;
      
      // Kiểm tra xem sách có thuộc chiến dịch nào không và trạng thái chiến dịch có bằng 1 hay không
      // (Tùy thuộc vào cấu trúc dữ liệu trả về của bạn là item.sach?.chien_dich?.trang_thai hay item.chien_dich?.trang_thai)
      const chienDich = item.sach?.chien_dich || item.chien_dich;
      const trangThaiChienDich = chienDich ? Number(chienDich.trang_thai) : 0;

      if (trangThaiChienDich === 1) {
        // Nếu chiến dịch đang bật (1), ưu tiên lấy giá giảm từ backend (item.don_gia hoặc giá sale)
        return Number(item.don_gia) || Number(item.sach?.gia) || 0;
      }
      
      // Nếu trạng thái là 0 hoặc không có chiến dịch hợp lệ, không áp dụng giảm giá (lấy giá gốc)
      return originalPrice;
    };

    // Lấy giá gốc ban đầu của sách để so sánh hiển thị gạch ngang
    const getOriginalPrice = (item) => {
      return Number(item.sach?.gia) || Number(item.don_gia) || 0;
    };

    // Tính phần trăm giảm giá: Chỉ trả về % sale nếu trạng thái chiến dịch = 1
    const getSalePercent = (item) => {
      const chienDich = item.sach?.chien_dich || item.chien_dich;
      const trangThaiChienDich = chienDich ? Number(chienDich.trang_thai) : 0;

      // Nếu chiến dịch tắt (0), coi như không có giảm giá
      if (trangThaiChienDich !== 1) {
        return 0;
      }

      const original = getOriginalPrice(item);
      const current = getFilteredItemPrice(item);
      if (original > current && original > 0) {
        return Math.round(((original - current) / original) * 100);
      }
      return Number(item.sach?.phan_tram_sale) || 0;
    };

  const handleQty = async (item, delta) => {
    const currentQty = parseInt(item.so_luong || 0);
    const newQty = currentQty + delta;
    if (newQty < 1) return;

    const maxStock = item.sach?.so_luong_ton ?? 999;
    if (newQty > maxStock) {
      toast.error(`Chỉ còn ${maxStock} sản phẩm trong kho`);
      return;
    }
    const idSach = item.sach?.sach_id || item.sach;
    
    if (!idSach) {
      console.error("❌ Không tìm thấy ID sách từ item:", item);
      return;
    }

    const effectivePrice = getFilteredItemPrice(item);

    setUpdating(idSach);
    
    setCartItems(prev => (prev || []).map(cartItem => {
      const cartItemId = cartItem.sach?.sach_id || cartItem.sach;
      return cartItemId === idSach
        ? { ...cartItem, so_luong: newQty, thanh_tien: newQty * effectivePrice }
        : cartItem;
    }));

    try {
      await cartAPI.updateQuantity(idSach, newQty);
    } catch (err) {
      console.error('❌ [DEBUG API ERROR] Update Quantity lỗi:', err);
      toast.error('Không thể cập nhật số lượng, vui lòng thử lại');
      
      // Hoàn tác nếu lỗi
      setCartItems(prev => (prev || []).map(cartItem => {
        const cartItemId = cartItem.sach?.sach_id || cartItem.sach;
        return cartItemId === idSach
          ? { ...cartItem, so_luong: currentQty, thanh_tien: currentQty * effectivePrice }
          : cartItem;
      }));
    } finally {
      setUpdating(null);
    }
  };

  const handleDelete = async (item) => {
    const idSach = item.sach?.sach_id || item.sach;
    
    if (!idSach) {
      console.error("❌ Không tìm thấy ID sách để xóa:", item);
      return;
    }

    setDeleting(idSach);
    const previousItems = [...cartItems];
    
    setCartItems(prev => (prev || []).filter(cartItem => {
      const cartItemId = cartItem.sach?.sach_id || cartItem.sach;
      return cartItemId !== idSach;
    }));
    
    toast.success('Đã xóa sản phẩm khỏi giỏ hàng');

    try {
      await cartAPI.removeItem(idSach);
    } catch (err) {
      console.error('❌ [DEBUG API ERROR] Remove Item lỗi:', err);
      toast.error('Không thể xóa sản phẩm, vui lòng thử lại');
      setCartItems(previousItems);
    } finally {
      setDeleting(null);
    }
  };

  const currentItems = cartItems || [];

  // Tính tổng tiền dựa trên đơn giá chuẩn từ backend
  const total = currentItems.reduce((s, i) => {
    const priceToCalc = getFilteredItemPrice(i);
    const quantity = parseInt(i.so_luong || 0);
    return s + (priceToCalc * quantity);
  }, 0);

  return (
    <div className="ds-page crt-page">
      <div className="ds-wrap">
        {!user && !loadingCart ? (
          <Empty title="Vui lòng đăng nhập" sub="Bạn cần đăng nhập để xem giỏ hàng"
            action={<Link to="/login" className="ds-btn-primary cart-login-btn">Đăng nhập ngay</Link>} />
        ) : !loadingCart && currentItems.length === 0 ? (
          <Empty title="Giỏ hàng đang trống" sub="Hãy chọn thêm sách để bắt đầu mua sắm"
            action={<Link to="/category" className="ds-btn-primary cart-browse-btn"><BookOpen size={16} />Khám phá sách</Link>} />
        ) : (
          <>
            <div className="ds-page-hd">
              <h1 className="ds-page-title"><ShoppingCart size={24} />Giỏ hàng
                {!loadingCart && <span className="crt-count">{cartCount} sản phẩm</span>}
              </h1>
            </div>

            <div className="crt-layout">
              <div className="crt-list-col">
                <div className="ds-card crt-list-card">
                  <div className="crt-list-head">
                    <span className="crt-h-product">Sản phẩm</span>
                    <span className="crt-h-price">Đơn giá</span>
                    <span className="crt-h-qty">Số lượng</span>
                    <span className="crt-h-total">Thành tiền</span>
                    <span />
                  </div>
    
                  {loadingCart
                    ? [...Array(3)].map((_, i) => <SkRow key={i} />)
                    : currentItems.map((item, idx) => {
                        const originalPrice = getOriginalPrice(item);
                        const salePrice = getFilteredItemPrice(item);
                        const salePercent = getSalePercent(item);
                        const quantity = parseInt(item.so_luong || 0);
                        const itemTotal = salePrice * quantity;

                        return (
                          <div key={item.sach_id || idx} className={`crt-row${idx < currentItems.length - 1 ? ' crt-row-sep' : ''}`}>
                            <div className="crt-item-info">
                              <Link to={`/product/${item.sach?.sach_id}`} className="crt-img-wrap">
                                <img
                                  src={getImageUrl(item.sach?.anh_bia)}
                                  alt={item.sach?.ten_sach || 'Sách'}
                                  className="crt-img"
                                  onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/400x600/e2e8f0/475569?text=Chua+co+anh'; }}
                                  referrerPolicy="no-referrer"
                                />
                              </Link>
                              <div className="crt-meta">
                                <Link to={`/product/${item.sach?.sach_id}`} className="crt-name">
                                  {item.sach?.ten_sach || `Sản phẩm #${item.sach_id}`}
                                </Link>
                                {Array.isArray(item.sach?.tac_gia) ? (
                                    <span className="crt-author">
                                      {item.sach.tac_gia.map(t => t.ten_tac_gia).join(', ')}
                                    </span>
                                  ) : (
                                    <span className="crt-author">{item.sach?.tac_gia?.ten_tac_gia}</span>
                                  )}
                                
                                <div className="crt-price-mobile">
                                  {salePercent > 0 ? (
                                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                      <span style={{ color: '#ef4444', fontWeight: 600 }}>{fmt(salePrice)}</span>
                                      <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '12px' }}>{fmt(originalPrice)}</span>
                                    </div>
                                  ) : (
                                    <span>{fmt(salePrice)}</span>
                                  )}
                                </div>
                              </div>
                            </div>
    
                            <div className="crt-h-price crt-price-val">
                              {salePercent > 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                  <span style={{ color: '#ef4444', fontWeight: 600 }}>{fmt(salePrice)}</span>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '12px' }}>{fmt(originalPrice)}</span>
                                    <span style={{ fontSize: '11px', background: '#fee2e2', color: '#dc2626', padding: '1px 4px', borderRadius: '4px', fontWeight: 500 }}>
                                      -{salePercent}%
                                    </span>
                                  </div>
                                </div>
                              ) : (
                                <span>{fmt(salePrice)}</span>
                              )}
                            </div>
    
                            <div className="crt-h-qty">
                              <div className="crt-qty">
                                <button className="crt-qty-btn" onClick={() => handleQty(item, -1)} disabled={quantity <= 1 || updating === (item.sach?.sach_id || item.sach)}><Minus size={12} /></button>
                                <span className="crt-qty-val">{updating === (item.sach?.sach_id || item.sach) ? <Loader size={13} className="ds-spin" /> : quantity}</span>
                                <button className="crt-qty-btn" onClick={() => handleQty(item, 1)} disabled={updating === (item.sach?.sach_id || item.sach)}><Plus size={12} /></button>
                              </div>
                            </div>

                            <span className="crt-h-total crt-total-val" style={{ color: salePercent > 0 ? '#ef4444' : 'inherit', fontWeight: salePercent > 0 ? 600 : 500 }}>
                              {fmt(itemTotal)}
                            </span>

                            <button
                              className="crt-del-btn"
                              onClick={() => handleDelete(item)}
                              disabled={deleting === (item.sach?.sach_id || item.sach)}
                              aria-label="Xóa sản phẩm"
                            >
                              {deleting === (item.sach?.sach_id || item.sach) ? (
                                <Loader size={15} className="ds-spin" />
                              ) : (
                                <Trash2 size={15} />
                              )}
                            </button>
                          </div>
                        );
                      })
                  }
                </div>
    
                <Link to="/category" className="crt-continue"> Tiếp tục mua sắm</Link>
              </div>
    
              <div className="crt-summary-col">
                <div className="ds-card crt-summary-card">
                  <h2 className="ds-card-title">Tóm tắt đơn hàng</h2>
                  <div className="crt-sum-body">
                    <div className="crt-sum-row"><span>Tạm tính ({cartCount} sản phẩm)</span><span>{fmt(total)}</span></div>
                    <div className="crt-sum-row"><span>Phí vận chuyển</span><span className="cart-free-tag">Miễn phí</span></div>
                    <div className="crt-sum-divider" />
                    <div className="crt-sum-total"><span>Tổng cộng</span><span className="crt-sum-amount">{fmt(total)}</span></div>
                    <button className="ds-btn-primary crt-checkout-btn" onClick={() => navigate('/checkout')} disabled={loadingCart || currentItems.length === 0} id="proceed-checkout-btn">
                      Tiến hành thanh toán
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Cart;