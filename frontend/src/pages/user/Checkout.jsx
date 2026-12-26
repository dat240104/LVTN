import axios from 'axios';
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { orderAPI, couponAPI } from '../../services/userService';
import {
  User, Phone, MapPin, MessageSquare, CreditCard, Truck,
  CheckCircle2, ShoppingCart, Loader, AlertCircle
} from 'lucide-react';
import { getImageUrl } from '../../utils';
import { motion } from 'motion/react';
import '../../styles/design-system.css';
import './Checkout.css';

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n) + 'đ';

const validators = {
  ten_nguoi_nhan: (v) => v.trim().length >= 2 ? '' : 'Họ tên tối thiểu 2 ký tự',
  sdt_nguoi_nhan: (v) => /^(0|\+84)[0-9]{9}$/.test(v.trim()) ? '' : 'SĐT không hợp lệ',
  dia_chi_giao_hang: (v) => v.trim().length >= 5 ? '' : 'Địa chỉ quá ngắn',
};

const Field = ({ ico: Ico, id, label, type = 'text', rows, form, errors, touched, onChange, onBlur }) => {
  const err = touched[id] && errors[id];
  const ok = touched[id] && !errors[id];
  return (
    <div className="ds-field">
      <label className="ds-label" htmlFor={id}>{label}</label>
      <div className="ds-input-wrap" style={{ alignItems: rows ? 'flex-start' : 'center' }}>
        <Ico size={15} className="ds-input-ico" style={rows ? { top: '14px' } : {}} />
        {rows ? (
          <textarea
            id={id}
            className={`ds-input ck-textarea${err ? ' has-error' : ok ? ' is-valid' : ''}`}
            rows={rows} placeholder={`Nhập ${label.toLowerCase()}...`}
            value={form[id]} onChange={e => onChange(id, e.target.value)} onBlur={() => onBlur(id)}
          />
        ) : (
          <input
            id={id} type={type} className={`ds-input${err ? ' has-error' : ok ? ' is-valid' : ''}`}
            placeholder={`Nhập ${label.toLowerCase()}...`}
            value={form[id]} onChange={e => onChange(id, e.target.value)} onBlur={() => onBlur(id)}
          />
        )}
        {ok && !rows && <CheckCircle2 size={15} color="#059669" style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />}
      </div>
      {err && <div className="ds-field-error"><AlertCircle size={11} /> {err}</div>}
    </div>
  );
};

const Checkout = () => {
  const { user } = useAuth();
  const { cartItems, loadingCart, fetchCart } = useCart();
  const navigate = useNavigate();
  
  const [submitting, setSubmitting] = useState(false);
  const [payMethod, setPayMethod] = useState('ONLINE');
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [selectedCoupon, setSelectedCoupon] = useState(null);
  const [discount, setDiscount] = useState(0);
  const [showCoupons, setShowCoupons] = useState(false);
  const [coupons, setCoupons] = useState([]);
  
  const [form, setForm] = useState({
    ten_nguoi_nhan: '',
    sdt_nguoi_nhan: '',
    dia_chi_giao_hang: '',
    ghi_chu: '',
  });

  const getFilteredItemPrice = (item) => {
    const sach = item.sach || {};
    let gia = Number(item.don_gia) || Number(sach.gia) || 0;
    
    const chienDich = sach.chienDich || item.chien_dich || sach.chien_dich;
    if (chienDich) {
      const trangThaiChienDich = Number(chienDich.trang_thai) || 0;
      if (trangThaiChienDich === 1 && chienDich.phan_tram_giam) {
        const phanTramGiam = Number(chienDich.phan_tram_giam);
        const giaGoc = Number(sach.gia) || gia;
        gia = giaGoc - (giaGoc * phanTramGiam / 100);
      }
    }
    
    const qty = Number(item.so_luong) || 1;
    return gia * qty;
  };

  const total = (cartItems || []).reduce((s, i) => {
    const itemPrice = getFilteredItemPrice(i);
    return s + (itemPrice > 0 ? itemPrice : parseFloat(i.thanh_tien || 0));
  }, 0);

  useEffect(() => {
    if (selectedCoupon) {
      const discountValue = (total * selectedCoupon.phan_tram_giam) / 100;
      setDiscount(discountValue);
    } else {
      setDiscount(0);
    }
  }, [total, selectedCoupon]);

  const handleShowCoupons = async () => {
    try {
      if (showCoupons) {
        setShowCoupons(false);
        return;
      }
      const res = await couponAPI.getAvailableCoupons();
      if (res.success) {
        setCoupons(res.data);
        setShowCoupons(true);
      }
    } catch (err) {
      console.error(err);
      toast.error('Không tải được danh sách khuyến mãi');
    }
  };
    
  const handleSelectCoupon = (coupon) => {
    setSelectedCoupon(coupon);
    const discountValue = (total * coupon.phan_tram_giam) / 100;
    setDiscount(discountValue);
    setShowCoupons(false);
    toast.success(`Đã áp dụng mã ${coupon.code}`);
  };

  useEffect(() => {
    if (user) {
      setForm({
        ten_nguoi_nhan: user.ho_ten || user.ten_dang_nhap || '',
        sdt_nguoi_nhan: user.so_dien_thoai || '',
        dia_chi_giao_hang: user.dia_chi || '',
        ghi_chu: '',
      });
    }
  }, [user]);

  const validateAll = () => {
    const newErrors = {};
    Object.keys(validators).forEach(k => {
      const err = validators[k](form[k] || '');
      if (err) newErrors[k] = err;
    });
    setErrors(newErrors);
    setTouched({ ten_nguoi_nhan: true, sdt_nguoi_nhan: true, dia_chi_giao_hang: true });
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (id, val) => setForm(prev => ({ ...prev, [id]: val }));
  const handleBlur = (id) => setTouched(prev => ({ ...prev, [id]: true }));

  const [qrModalData, setQrModalData] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateAll() || !cartItems.length) {
      toast.error('Vui lòng kiểm tra lại thông tin giao hàng và giỏ hàng');
      return;
    }

    setSubmitting(true);
    try {
      const finalPayableTotal = Math.max(0, total - discount);

      const orderPayload = {
        ho_ten: form.ten_nguoi_nhan,
        so_dien_thoai: form.sdt_nguoi_nhan,
        dia_chi: form.dia_chi_giao_hang,
        ghi_chu: form.ghi_chu,
        phuong_thuc_thanh_toan: payMethod === 'ONLINE' ? 'TRANS' : 'COD',
        ma_giam_gia: selectedCoupon?.ma_id || null,
        so_tien_giam: discount
      };

      const res = await orderAPI.checkout(orderPayload);

      if (res && res.success) {
        setSubmitting(false);

        if (payMethod === 'ONLINE') {
          setQrModalData({
            orderId: res.don_hang_id,
            amount: res.thanh_tien || finalPayableTotal
          });
        } else {
          await fetchCart();
          navigate('/confirm', { state: { orderId: res.don_hang_id } });
        }
      } else {
        toast.error(res?.message || 'Có lỗi xảy ra khi tạo đơn hàng');
        setSubmitting(false);
      }
    } catch (err) {
      console.error(err);
      const errorMsg = err.response?.data?.message || err.message || 'Lỗi hệ thống không xác định';
      toast.error(errorMsg);
      setSubmitting(false);
    }
  };

  const finalTotal = Math.max(0, total - discount);

  return (
    <div className="ds-page">
      <div className="ds-wrap checkout-container">
        <div className="ds-page-hd">
          <h1 className="ds-page-title"><ShoppingCart size={22} /> Thanh toán</h1>
        </div>

        <form onSubmit={handleSubmit} id="ck-form" noValidate className="ck-layout">
          <div className="ck-col-main">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="ds-card">
              <h2 className="ds-card-title"><MapPin size={16} /> Thông tin giao hàng</h2>
              <div className="ck-card-bd">
                <div className="ck-field-grid">
                  <Field id="ten_nguoi_nhan" label="Họ và tên người nhận" ico={User} form={form} errors={errors} touched={touched} onChange={handleChange} onBlur={handleBlur} />
                  <Field id="sdt_nguoi_nhan" label="Số điện thoại" ico={Phone} type="tel" form={form} errors={errors} touched={touched} onChange={handleChange} onBlur={handleBlur} />
                </div>
                <Field id="dia_chi_giao_hang" label="Địa chỉ giao hàng" ico={MapPin} rows={3} form={form} errors={errors} touched={touched} onChange={handleChange} onBlur={handleBlur} />
                <Field id="ghi_chu" label="Ghi chú đơn hàng" ico={MessageSquare} rows={2} form={form} errors={errors} touched={touched} onChange={handleChange} onBlur={handleBlur} />
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="ds-card">
              <h2 className="ds-card-title"><CreditCard size={16} /> Phương thức thanh toán</h2>
              <div className="ck-pay-bd">
                <label className={`ck-pay-opt${payMethod === 'ONLINE' ? ' active' : ''}`}>
                  <input type="radio" name="pay" checked={payMethod === 'ONLINE'} onChange={() => setPayMethod('ONLINE')} className="ck-pay-radio" />
                  <span className="ck-pay-emoji">🏦</span>
                  <div className="ck-pay-txt">
                    <strong>Chuyển khoản / QR Code</strong>
                    <span>Quét mã thanh toán nhanh chóng qua cổng thanh toán</span>
                  </div>
                  {payMethod === 'ONLINE' && <CheckCircle2 size={18} color="#059669" className="ck-pay-chk" />}
                </label>

                <label className={`ck-pay-opt${payMethod === 'COD' ? ' active' : ''}`}>
                  <input type="radio" name="pay" checked={payMethod === 'COD'} onChange={() => setPayMethod('COD')} className="ck-pay-radio" />
                  <span className="ck-pay-emoji">🚚</span>
                  <div className="ck-pay-txt">
                    <strong>Thanh toán khi nhận hàng (COD)</strong>
                    <span>Trả tiền mặt cho shipper khi nhận sách</span>
                  </div>
                  {payMethod === 'COD' && <CheckCircle2 size={18} color="#059669" className="ck-pay-chk" />}
                </label>

                {payMethod === 'COD' && (
                  <div className="ck-cod-box">
                    <Truck size={17} color="#2563eb" />
                    <span>Bạn sẽ thanh toán <strong>{fmt(finalTotal)}</strong> khi nhận hàng. Giao hàng từ 2-5 ngày làm việc.</span>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
          
          <div className="ck-col-side">
            <div className="ck-summary-card">
              <h2 className="ds-card-title">Tóm tắt đơn hàng</h2>
              
              <div className="ck-coupon-box">
                <div className="ck-coupon-header">
                  <span>🎁 Mã giảm giá</span>
                  <button type="button" className="ck-coupon-btn" onClick={handleShowCoupons}>
                    {showCoupons ? 'Ẩn bớt' : 'Xem thêm'}
                  </button>
                </div>
                {showCoupons && (
                  <div className="ck-coupon-list">
                    {coupons.length === 0 ? (
                      <div className="ck-coupon-empty">Không có mã giảm giá</div>
                    ) : (
                      coupons.map(coupon => (
                        <div key={coupon.ma_id} className="ck-coupon-item" onClick={() => handleSelectCoupon(coupon)}>
                          <div>
                            <strong>{coupon.code}</strong>
                            <p>Giảm {coupon.phan_tram_giam}%</p>
                          </div>
                          <button type="button" className="ck-coupon-choose">Chọn</button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {selectedCoupon && (
                <div className="ck-coupon-success" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>✓ Đã áp dụng mã: <strong>{selectedCoupon.code}</strong> (-{selectedCoupon.phan_tram_giam}%)</span>
                  <button 
                    type="button" 
                    onClick={() => { setSelectedCoupon(null); setDiscount(0); }} 
                    style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '12px' }}
                  >
                    Bỏ chọn
                  </button>
                </div>
              )}

              <div className="ck-card-bd">
                {loadingCart ? (
                  <Loader size={24} className="ds-spin" />
                ) : (
                  <div className="ck-sum-list">
                    {cartItems.map(it => {
                      const sach = it.sach || {};
                      const giaGoc = Number(sach.gia) || Number(it.don_gia) || 0;
                      const donGiaItem = Number(it.don_gia) || giaGoc;
                      const chienDich = sach.chienDich || it.chien_dich || sach.chien_dich;
                      let trangThaiChienDich = chienDich ? Number(chienDich.trang_thai) : 0;
                      let phanTram = chienDich ? Number(chienDich.phan_tram_giam) || 0 : 0;
                      if (phanTram === 0 && giaGoc > donGiaItem && giaGoc > 0) {
                        trangThaiChienDich = 1;
                        phanTram = Math.round(((giaGoc - donGiaItem) / giaGoc) * 100);
                      }
                      const giaHienTai = (trangThaiChienDich === 1 && phanTram > 0) ? donGiaItem : giaGoc;
                      return (
                        <div key={it.sach_id || it.gio_hang_item_id} className="ck-sum-item" style={{ alignItems: 'flex-start' }}>
                          <img src={getImageUrl(sach.anh_bia)} alt="cover" className="ck-sum-img"/>
                          <div className="ck-sum-info" style={{ flex: 1 }}>
                            <span className="ck-sum-name">{sach.ten_sach}</span>
                            {sach.nguoi_dung?.ho_ten && (
                              <span style={{ fontSize: '12px', color: '#64748b', display: 'block', marginBottom: '2px' }}>
                                {sach.nguoi_dung.ho_ten}
                              </span>
                            )}
                            <span className="ck-sum-qty">Số lượng: {it.so_luong}</span>
                          </div>
                          
                          <div style={{ textAlign: 'right' }}>
                            {trangThaiChienDich === 1 && phanTram > 0 ? (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                                <span className="ck-sum-price" style={{ color: '#ef4444' }}>{fmt(giaHienTai)}</span>
                                <div style={{ display: 'flex', gap: '4px', alignItems: 'center', fontSize: '11px' }}>
                                  <span style={{ textDecoration: 'line-through', color: '#94a3b8' }}>{fmt(giaGoc)}</span>
                                  <span style={{ color: '#ef4444', background: '#fee2e2', padding: '1px 4px', borderRadius: '4px' }}>-{phanTram}%</span>
                                </div>
                              </div>
                            ) : (
                              <span className="ck-sum-price">{fmt(giaHienTai)}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="ck-sum-line" />
                <div className="ck-sum-totals">
                  <div className="ck-sum-tr">
                    <span>Tạm tính</span>
                    <span>{fmt(total)}</span>
                  </div>
                  {selectedCoupon && (
                    <div className="ck-sum-tr">
                      <span>Giảm giá</span>
                      <span className="ck-discount">-{fmt(discount)}</span>
                    </div>
                  )}
                  <div className="ck-sum-tr">
                    <span>Phí giao hàng</span>
                    <span>Miễn phí</span>
                  </div>
                  <div className="ck-sum-tr ck-sum-grand">
                    <span>Tổng cộng</span>
                    <span>{fmt(finalTotal)}</span>
                  </div>
                </div>

                <button type="submit" className="ds-btn-primary" disabled={submitting || loadingCart || !cartItems.length}>
                  {submitting ? <><Loader size={17} className="ds-spin" /> Đang xử lý...</> : 'Xác nhận đặt hàng'}
                </button>
                <Link to="/cart" className="ck-back">Quay lại giỏ hàng</Link>
              </div>
            </div>
          </div>
        </form>

        {qrModalData && (
          <QrPaymentModal
            orderId={qrModalData.orderId}
            amount={qrModalData.amount}
            onClose={() => setQrModalData(null)}
            onSuccess={async (id) => {
              await fetchCart();
              setQrModalData(null);
              navigate('/confirm', { state: { orderId: id } });
            }}
          />
        )}
      </div>
    </div>
  );
};

const QrPaymentModal = ({ orderId, amount, onClose, onSuccess }) => {
  const { fetchCart } = useCart();
  const BANK_ID = 'VPBank';
  const ACCOUNT_NO = '0000000003';
  const MEMO = `DH${orderId}`;

  const qrUrl = `https://qr.sepay.vn/img?bank=${BANK_ID}&acc=${ACCOUNT_NO}&template=compact&amount=${amount}&des=${MEMO}`;

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const token = localStorage.getItem('token'); 
        const res = await axios.get(`http://localhost:8000/api/donhang/status-trans/${orderId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (res.data?.is_paid || ['CHỜ XÁC NHẬN', 'ĐANG_GIAO_HÀNG', 'ĐÃ_GIAO_HÀNG'].includes(res.data?.trang_thai_don_hang)) {
          clearInterval(interval);
          toast.success('Thanh toán thành công!');
          onSuccess(orderId);
        }
      } catch (err) {
        console.error("Lỗi polling kiểm tra thanh toán:", err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [orderId, onSuccess]);

  return (
    <div className="qr-modal-overlay">
      <div className="qr-modal-content">
        <h3>Thanh toán qua mã VietQR</h3>
        <p>Mã đơn hàng: <strong style={{ color: '#ef4444' }}>{MEMO}</strong></p>
        <p>Số tiền: <strong>{fmt(amount)}</strong></p>
        
        <div style={{ margin: '15px 0' }}>
          <img src={qrUrl} alt="VietQR SePay" style={{ width: '230px', height: '230px', borderRadius: '8px' }} />
        </div>

        <p style={{ fontSize: '13px', color: '#666' }}>
          ⏳ Hệ thống đang chờ nhận tiền và sẽ tự động chuyển trang...
        </p>

        <button 
          type="button" 
          onClick={async () => {
            try {
              const token = localStorage.getItem('token');
              await axios.post(`http://localhost:8000/api/donhang/cancel-expired/${orderId}`, {}, {
                headers: { Authorization: `Bearer ${token}` }
              });
              toast.info('Đã hủy giao dịch thanh toán');
            } catch (e) {
              console.error(e);
            } finally {
              await fetchCart();
              onClose();
            }
          }}
          style={{ marginTop: '10px', padding: '6px 16px', background: '#e2e8f0', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
        >
          Đóng cửa sổ
        </button>
      </div>
    </div>
  );
};

export default Checkout;