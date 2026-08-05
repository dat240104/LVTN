import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart, Package, Plus, Minus,
  AlertCircle, CheckCircle2, RefreshCw,
  Loader, ChevronRight, BookOpen,
  Hash, Scale, Maximize2, Layers,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { bookAPI, cartAPI } from '../../services/userService';
import { userAxios as axiosClient } from '../../axiosClient';
import { getImageUrl } from '../../utils';
import './ProductDetail.css';

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n || 0) + '₫';

// Helper hiển thị tên tác giả an toàn (vì là mảng object từ belongsToMany)
const renderTacGia = (tacGiaData) => {
  if (Array.isArray(tacGiaData)) {
    return tacGiaData.map(t => t.ten_tac_gia).join(', ');
  }
  return tacGiaData || '';
};

/* ══════════════ Skeleton ══════════════ */
const Skeleton = () => (
  <div className="pd3-root">
    <div className="pd3-wrap">
      <div className="pd3-sk pd3-sk-breadcrumb" />
      <div className="pd3-main-card">
        <div className="pd3-main-grid">
          <div className="pd3-img-col">
            <div className="pd3-sk pd3-sk-image" />
          </div>
          <div className="pd3-info-col pd3-info-stack">
            <div className="pd3-sk pd3-sk-badge" />
            <div className="pd3-sk pd3-sk-title" />
            <div className="pd3-sk pd3-sk-author" />
            <div className="pd3-sk pd3-sk-price" />
            <div className="pd3-sk pd3-sk-meta" />
            <div className="pd3-sk-actions-wrap">
              <div className="pd3-sk pd3-sk-btn" />
              <div className="pd3-sk pd3-sk-btn" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

/* ══════════════ Error ══════════════ */
const ErrorUI = ({ onRetry }) => (
  <div className="pd3-root">
    <div className="pd3-wrap">
      <div className="pd3-error-wrap">
        <AlertCircle size={52} color="#e53e3e" className="pd3-error-icon" />
        <h2 className="pd3-error-title">Không tìm thấy sản phẩm</h2>
        <p className="pd3-error-sub">Sản phẩm có thể đã bị xóa hoặc đường dẫn không đúng.</p>
        <div className="pd3-error-actions">
          <Link to="/category" className="pd3-btn-outline">
            <BookOpen size={15} /> Xem sản phẩm khác
          </Link>
          <button className="pd3-btn-solid" onClick={onRetry}>
            <RefreshCw size={15} /> Thử lại
          </button>
        </div>
      </div>
    </div>
  </div>
);

/* ══════════════ Related Card ══════════════ */
const RelCard = ({ sach }) => {
  const price = Number(sach.gia_ban) > 0 ? Number(sach.gia_ban) : Number(sach.gia);
  const hasDisc = Number(sach.gia_ban) > 0 && Number(sach.gia_ban) < Number(sach.gia);

  return (
    <Link to={`/product/${sach?.sach_id}`} className="pd3-rel-card">
      <div className="pd3-rel-img">
        <img
          src={getImageUrl(sach.anh_bia)}
          alt={sach.ten_sach}
          loading="lazy"
          onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/400x600/e2e8f0/475569?text=Chua+co+anh'; }}
        />
        {Number(sach.so_luong_ton) <= 0 && <span className="pd3-oos-badge">Hết hàng</span>}
      </div>
      <div className="pd3-rel-body">
        <p className="pd3-rel-name">{sach.ten_sach}</p>
        {sach.tac_gia && <p className="pd3-rel-author">{renderTacGia(sach.tac_gia)}</p>}
        <div className="pd3-rel-price-row" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <p className="pd3-rel-price" style={{ color: '#e53e3e', fontWeight: 'bold' }}>{fmt(price)}</p>
          {hasDisc && <p className="pd3-rel-price-old" style={{ textDecoration: 'line-through', color: '#888', fontSize: '0.85rem' }}>{fmt(sach.gia)}</p>}
        </div>
      </div>
    </Link>
  );
};

/* ══════════════ Main Component ══════════════ */
const ProductDetail = () => {
  const { id }       = useParams();
  const navigate      = useNavigate();
  const { user }      = useAuth();
  const { fetchCart } = useCart();

  const [book,    setBook]   = useState(null);
  const [loading, setLoad]   = useState(true);
  const [error,   setError]  = useState(false);
  const [qty,     setQty]    = useState(1);
  const [adding,  setAdding] = useState(false);
  const [buying,  setBuying] = useState(false);
  const [related, setRel]    = useState([]);
  const [loadRel, setLoadRel]= useState(false);

  const fetchBook = useCallback(async () => {
    setLoad(true); setError(false);
    try {
      const res = await bookAPI.getDetail(id);
          console.log("Dữ liệu chi tiết sản phẩm trả về từ API:", res);

      if (res.success && res.data) {
        const data = res.data;
        setBook(data);
        if (data.loai_sach_id || data.loai_sach) {
          const loaiId = data.loai_sach_id || data.loai_sach;
          setLoadRel(true);
          bookAPI.getFiltered({ loai_sach_id: loaiId, size: 6 })
            .then(r => {
              if (r.success) {
                const list = r.data || [];
                setRel(list.filter(b => b.sach_id !== data.sach_id).slice(0, 5));
              }
            })
            .catch(() => {})
            .finally(() => setLoadRel(false));
        }
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    } finally {
      setLoad(false);
    }
  }, [id]);

  useEffect(() => { fetchBook(); setQty(1); }, [fetchBook]);

  const needLogin = () => { 
    toast.error('Vui lòng đăng nhập để thực hiện chức năng này'); 
    navigate('/login'); 
  };

  const handleAdd = async () => {
    if (!user) return needLogin();
    if (!book) return;

    setAdding(true);
    try {
      const response = await cartAPI.addToCart({
        sach_id: book.sach_id,
        so_luong: qty || 1
      });

      if (response && response.success) {
        toast.success("Thêm vào giỏ hàng thành công!");
        if (fetchCart) await fetchCart();
      } else {
        toast.error(response?.message || "Không thể thêm vào giỏ hàng.");
      }
    } catch (error) {
      if (error.response && error.response.status === 401) {
        needLogin();
      } else if (error.response && error.response.data) {
        toast.error(error.response.data.message || "Lỗi thêm vào giỏ hàng");
      } else {
        toast.error(error.message || "Không thể kết nối đến máy chủ, vui lòng thử lại!");
      }
    } finally {
      setAdding(false);
    }
  };

  const handleBuy = async () => {
    if (!user) return needLogin();
    if (!book) return;
    
    setBuying(true);
    try {
      const res = await cartAPI.addToCart({ 
        sach_id: book.sach_id,
        so_luong: qty 
      });
      
      if (res && res.success) {
        if (fetchCart) await fetchCart();
        navigate('/checkout');
      } else { 
        toast.error(res?.message || 'Có lỗi xảy ra khi xử lý đặt hàng'); 
      }
    } catch (e) { 
      toast.error(e.response?.data?.message || 'Không thể tiến hành mua ngay sản phẩm này'); 
    } finally {
      setBuying(false);
    }
  };

  if (loading) return <Skeleton />;
  if (error || !book) return <ErrorUI onRetry={fetchBook} />;

  const isNgungBan  = Number(book.trang_thai) === 0;
  const oos         = Number(book.so_luong_ton) <= 0 || isNgungBan;
  
  // Tính toán giá hiển thị chính xác dựa vào gia_ban và gia gốc
  const finalPrice  = Number(book.gia_ban) > 0 ? Number(book.gia_ban) : Number(book.gia);
  const hasDisc     = Number(book.gia_ban) > 0 && Number(book.gia_ban) < Number(book.gia);
  const tacGiaStr   = renderTacGia(book.tac_gia);

  return (
    <div className="pd3-root">
      <div className="pd3-wrap">

        {/* ── Breadcrumb ── */}
        <nav className="pd3-bc">
          <Link to="/" className="pd3-bc-a">Trang chủ</Link>
          <ChevronRight size={12} className="pd3-bc-sep" />
          <Link to="/category" className="pd3-bc-a">Sản phẩm</Link>
          <ChevronRight size={12} className="pd3-bc-sep" />
          <span className="pd3-bc-cur">{book.ten_sach}</span>
        </nav>

        {/* ════════════ CARD 1: Thông tin chính ════════════ */}
        <div className="pd3-main-card">
          <div className="pd3-main-grid">

            {/* ── Cột trái: ảnh ── */}
            <div className="pd3-img-col">
              <div className="pd3-img-frame">
                <img
                  src={getImageUrl(book.anh_bia)}
                  alt={book.ten_sach} className="pd3-img"
                  onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/400x600/e2e8f0/475569?text=Chua+co+anh'; }}
                />
                {oos && <div className="pd3-img-oos">Hết hàng</div>}
              </div>
            </div>

            {/* ── Cột phải: info ── */}
            <div className="pd3-info-col">
              {book.loaisach?.ten_loai && (
                <span className="pd3-badge">{book.loaisach.ten_loai}</span>
              )}

              <h1 className="pd3-title">{book.ten_sach}</h1>

              <div className="pd3-meta">
                {tacGiaStr && (
                  <span>Tác giả: <strong>{tacGiaStr}</strong></span>
                )}
                {tacGiaStr && book.nha_xuat_ban && <span className="pd3-dot">·</span>}
                {book.nha_xuat_ban && (
                  <span>NXB: <strong>{book.nha_xuat_ban}</strong></span>
                )}
              </div>

              <div className="pd3-hline" />

              <div className="pd3-price-row" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span className="pd3-price" style={{ fontSize: '1.8rem', fontWeight: '700', color: '#e53e3e' }}>{fmt(finalPrice)}</span>
                {hasDisc && <span className="pd3-price-old" style={{ textDecoration: 'line-through', color: '#a0aec0', fontSize: '1.1rem' }}>{fmt(book.gia)}</span>}
              </div>

              <div className={`pd3-stock${oos ? ' oos' : ''}`}>
                {isNgungBan 
                  ? <><AlertCircle size={13} /> Sản phẩm ngưng bán</>
                  : oos
                    ? <><AlertCircle size={13} /> Hết hàng</>
                    : <><CheckCircle2 size={13} /> Còn hàng <em>({book.so_luong_ton} cuốn)</em></>
                }
              </div>

              {(book.so_trang || book.trong_luong || book.kich_thuoc) && (
                <div className="pd3-quick-specs">
                  {book.so_trang  && <span><Hash size={12}/> {book.so_trang} trang</span>}
                  {book.kich_thuoc && <span><Maximize2 size={12}/> {book.kich_thuoc}</span>}
                  {book.trong_luong && <span><Scale size={12}/> {book.trong_luong}g</span>}
                </div>
              )}
              <div className="pd3-hline" />
              
              {!oos && (
                <div className="pd3-qty-row">
                  <span className="pd3-qty-label">Số lượng</span>
                  <div className="pd3-qty-ctrl">
                    <button className="pd3-qty-btn"
                      onClick={() => setQty(q => Math.max(1, q - 1))}
                      disabled={qty <= 1}><Minus size={13} /></button>
                    <span className="pd3-qty-num">{qty}</span>
                    <button className="pd3-qty-btn"
                      onClick={() => setQty(q => Math.min(book.so_luong_ton, q + 1))}
                      disabled={qty >= book.so_luong_ton}><Plus size={13} /></button>
                  </div>
                </div>
              )}

              <div className="pd3-actions">
                <button
                  id="add-to-cart-btn"
                  className="pd3-btn-outline"
                  onClick={handleAdd}
                  disabled={oos || adding}
                >
                  {adding ? <Loader size={15} className="pd3-spin" /> : <ShoppingCart size={15} />}
                  {adding ? 'Đang thêm...' : 'Thêm vào giỏ hàng'}
                </button>
                <button
                  id="buy-now-btn"
                  className="pd3-btn-solid"
                  onClick={handleBuy}
                  disabled={oos || buying}
                >
                  {buying ? <Loader size={15} className="pd3-spin" /> : <Package size={15} />}
                  {buying ? 'Đang xử lý...' : 'Mua ngay'}
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="pd3-detail-card">
          <div className="pd3-specs-wrap">
            <h2 className="pd3-section-title">
              <span className="pd3-title-bar" />
              Thông tin chi tiết
            </h2>
            <table className="pd3-specs">
              <tbody>
                {book.nha_cung_cap && (
                  <tr>
                    <td>Tên Nhà Cung Cấp</td>
                    <td>{book.nha_cung_cap}</td>
                  </tr>
                )}
                {tacGiaStr && (
                  <tr>
                    <td>Tác giả</td>
                    <td>{tacGiaStr}</td>
                  </tr>
                )}
                {book.nha_xuat_ban && (
                  <tr>
                    <td>Nhà xuất bản</td>
                    <td>{book.nha_xuat_ban}</td>
                  </tr>
                )}
                {book.loai_sach?.ten_loai && (
                  <tr>
                    <td>Thể loại</td>
                    <td>{book.loai_sach?.ten_loai}</td>
                  </tr>
                )}
                {Boolean(book.trong_luong) && (
                  <tr>
                    <td>Trọng lượng (gr)</td>
                    <td>{book.trong_luong}</td>
                  </tr>
                )}
                {Boolean(book.chieu_dai || book.chieu_rong || book.chieu_cao) && (
                  <tr>
                    <td>Kích thước (D x R x C)</td>
                    <td>{parseFloat(book.chieu_dai)} x {parseFloat(book.chieu_rong)} x {parseFloat(book.chieu_cao)}cm</td>
                  </tr>
                )}
                {Boolean(book.so_trang) && (
                  <tr>
                    <td>Số trang</td>
                    <td>{book.so_trang}</td>
                  </tr>
                )}
                <tr>
                  <td>Tình trạng</td>
                  <td style={{ color: oos ? '#dc2626' : '#059669', fontWeight: 600 }}>
                    {isNgungBan
                      ? 'Ngưng bán'
                      : oos
                        ? 'Hết hàng'
                        : `Còn ${book.so_luong_ton} cuốn`}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {book.mo_ta && <div className="pd3-card-div" />}

          {book.mo_ta && (
            <div className="pd3-desc-wrap">
              <h2 className="pd3-section-title">
                <span className="pd3-title-bar" />
                Mô tả sản phẩm
              </h2>
              <div className="pd3-desc">
                {book.mo_ta.split('\n').map((line, i) =>
                  line.trim() ? <p key={i}>{line}</p> : <br key={i} />
                )}
              </div>
            </div>
          )}
        </div>

        {/* ════════════ CARD 3: Sản phẩm liên quan ════════════ */}
        {(loadRel || related.length > 0) && (
          <div className="pd3-related-card">
            <div className="pd3-rel-hd">
              <h2 className="pd3-section-title pd3-section-title-mod">
                <span className="pd3-title-bar" />
                Có thể bạn cũng thích
              </h2>
              <Link to="/category" className="pd3-rel-viewall">Xem tất cả <ChevronRight size={13} /></Link>
            </div>
            <div className="pd3-rel-grid">
              {loadRel
                ? [...Array(5)].map((_, i) => (
                    <div key={i} className="pd3-rel-card pd3-rel-card-sk">
                      <div className="pd3-rel-img">
                        <div className="pd3-sk pd3-rel-img-sk" />
                      </div>
                      <div className="pd3-rel-body">
                        <div className="pd3-sk pd3-rel-name-sk" />
                        <div className="pd3-sk pd3-rel-price-sk" />
                      </div>
                    </div>
                  ))
                : related.map(s => <RelCard key={s.sach_id} sach={s} />)
              }
            </div>
          </div>
        )}  

      </div>
    </div>
  );
};

export default ProductDetail;