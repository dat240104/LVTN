import React from 'react';
import { Link } from 'react-router-dom';
import { getImageUrl } from '../utils';
import '../styles/pc.css';

const ProductCard = ({ sach }) => {
  const giaGoc = Number(sach?.gia) || 0;
  const giaBan = Number(sach?.gia_ban) || giaGoc;
  
  // Tự động kiểm tra có giảm giá hay không (giá bán nhỏ hơn giá gốc)
  const hasDisc = giaBan < giaGoc && giaGoc > 0;
  
  // Ưu tiên lấy phan_tram_sale từ backend, nếu không có thì tự tính toán phần trăm
  const phanTram = Number(sach?.phan_tram_sale) || (hasDisc ? Math.round(((giaGoc - giaBan) / giaGoc) * 100) : 0);
  
  const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n) + ' đ';

  return (
    <Link to={`/product/${sach?.sach_id}`} className="pc2-card">
      <div className="pc2-img-wrap">
        <img
          src={getImageUrl(sach?.anh_bia)}
          alt={sach?.ten_sach}
          className="pc2-img"
          loading="lazy"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = 'https://placehold.co/400x600/e2e8f0/475569?text=Chua+co+anh';
          }}
        />

        {hasDisc && <span className="pc2-badge-sale">-{phanTram}%</span>}

        {Number(sach?.so_luong_ton) <= 0 ? (
          <span className="pc2-oos">Hết hàng</span>
        ) : Number(sach?.trang_thai) === 0 && (
          <span className="pc2-oos" style={{ background: '#e53e3e' }}>Ngưng bán</span>
        )}
      </div>
      
      <div className="pc2-body">
        <p className="pc2-name">{sach?.ten_sach}</p>
        
        <div className="pc2-price-wrap">
          {hasDisc ? (
            <div className="pc2-price-sale-layout">
              <div className="pc2-top-price-row">
                <span className="pc2-price">{fmt(giaBan)}</span>
                <span className="pc2-inline-badge">-{phanTram}%</span>
              </div>
              <div className="pc2-bottom-price-row">
                <span className="pc2-price-old">{fmt(giaGoc)}</span>
              </div>
            </div>
          ) : (
            <div className="pc2-top-price-row">
              <span className="pc2-price">{fmt(giaGoc)}</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;