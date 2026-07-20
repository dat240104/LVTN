import React from 'react';
import { Link } from 'react-router-dom';
import { getImageUrl } from '../utils';

const ProductCard = ({ sach }) => {
  const phanTram = sach.phan_tram_sale || 0;
  const giaGoc = Number(sach.gia) || 0;
  const giaBan = sach.gia_ban || giaGoc;
  
  const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n) + ' đ';

  return (
    <Link to={`/product/${sach?.sach_id}`} className="pc2-card">
      <div className="pc2-img-wrap">
        {/* Badge giảm giá */}
        {phanTram > 0 && (
          <span className="pc2-sale-badge">-{phanTram}%</span>
        )}

        <img
          src={getImageUrl(sach.anh_bia)}
          alt={sach.ten_sach}
          className="pc2-img"
          loading="lazy"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = 'https://placehold.co/400x600/e2e8f0/475569?text=Chua+co+anh';
          }}
        />

        {Number(sach.so_luong_ton) <= 0 ? (
          <span className="pc2-oos">Hết hàng</span>
        ) : Number(sach.trang_thai) === 0 && (
          <span className="pc2-oos" style={{ background: '#e53e3e' }}>Ngưng bán</span>
        )}
      </div>
      
      <div className="pc2-body">
        <p className="pc2-name">{sach.ten_sach}</p>
        
        <div className="pc2-price-wrap">
          {phanTram > 0 && (
            <p className="pc2-price-old">{fmt(giaGoc)}</p>
          )}
          <p className="pc2-price">{fmt(giaBan)}</p>
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;