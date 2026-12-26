import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Search, Trash2, Loader,
  CheckCircle
} from 'lucide-react';
import { AdminAPI } from '../../services/adminService';
import toast from 'react-hot-toast';
import BookAutocomplete from '../admin/book';
import '../../styles/order.css';
import '../../styles/design-system.css';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const BANK_ID = import.meta.env.VITE_SEPAY_BANK || 'VPBank';
const ACCOUNT_NO = import.meta.env.VITE_SEPAY_ACC || '0000000003';

const fmtMoney = (n) => new Intl.NumberFormat('vi-VN').format(Number(n || 0)) + 'đ';

const StaffQrModal = ({ orderId, amount, onClose, onCompleted }) => {
  const memo = `DH${orderId}`;
  const qrUrl = `https://qr.sepay.vn/img?bank=${encodeURIComponent(BANK_ID)}&acc=${encodeURIComponent(ACCOUNT_NO)}&template=compact&amount=${Number(amount || 0)}&des=${encodeURIComponent(memo)}`;

  useEffect(() => {
    if (!orderId) return;

    const interval = setInterval(async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get(`${API_BASE}/donhang/status-trans/${orderId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });

        const status = res.data?.trang_thai_don_hang;
        if (
          res.data?.is_paid ||
          ['CHỜ XÁC NHẬN', 'ĐÃ THANH TOÁN', 'ĐANG_GIAO_HÀNG', 'ĐÃ_GIAO_HÀNG', 'HOÀN THÀNH'].includes(status)
        ) {
          clearInterval(interval);
          toast.success(`Đơn ${memo} đã nhận thanh toán!`);
          onCompleted();
        }
      } catch (err) {
        console.error('Lỗi kiểm tra trạng thái thanh toán POS:', err);
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [orderId, memo, onCompleted]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '16px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '400px',
          background: '#fff',
          borderRadius: '14px',
          padding: '24px',
          textAlign: 'center',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.2)',
        }}
      >
        <h3 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>
          Thanh toán chuyển khoản / QR
        </h3>
        <p style={{ margin: '4px 0', fontSize: '14px', color: '#334155' }}>
          Nội dung chuyển khoản: <strong style={{ color: '#ef4444' }}>{memo}</strong>
        </p>
        <p style={{ margin: '4px 0', fontSize: '15px', color: '#0f172a' }}>
          Số tiền: <strong style={{ color: '#2563eb' }}>{fmtMoney(amount)}</strong>
        </p>

        <div
          style={{
            margin: '16px auto',
            width: '236px',
            height: '236px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '8px',
            background: '#fff',
          }}
        >
          <img
            src={qrUrl}
            alt={`VietQR ${memo}`}
            style={{ width: '216px', height: '216px', objectFit: 'contain', borderRadius: '6px' }}
          />
        </div>

        <p style={{ margin: '0 0 16px', fontSize: '12.5px', color: '#64748b' }}>
          ⏳ Đang chờ xác nhận chuyển khoản cho mã <strong>{memo}</strong>...
        </p>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={onCompleted}
            style={{
              padding: '8px 16px',
              background: '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            Hoàn tất đơn
          </button>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              background: '#e2e8f0',
              color: '#334155',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 500,
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

const StaffSales = () => {
  const [books, setBooks] = useState([]);
  const [loadingBooks, setLoadingBooks] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [qrModalData, setQrModalData] = useState(null);

  const [customerType, setCustomerType] = useState('guest');
  const [searchPhone, setSearchPhone] = useState('');
  const [memberInfo, setMemberInfo] = useState(null);

  const [formCreate, setFormCreate] = useState({
    ho_ten: 'Khách vãng lai',
    so_dien_thoai: '0900000000',
    dia_chi: 'Mua tại cửa hàng',
    ghi_chu: 'Khách mua trực tiếp tại quầy',
    phuong_thuc_thanh_toan: 'COD',
    items: []
  });

  useEffect(() => {
    fetchBooks();
  }, []);

  const fetchBooks = async (keyword = '') => {
    try {
      setLoadingBooks(true);
      const response = await AdminAPI.getBooks({ search: keyword, size: 50 });
      let bookList = [];
      if (Array.isArray(response)) {
        bookList = response;
      } else if (response && Array.isArray(response.content)) {
        bookList = response.content;
      } else if (response && Array.isArray(response.data)) {
        bookList = response.data;
      } else if (response?.data?.content && Array.isArray(response.data.content)) {
        bookList = response.data.content;
      }
      setBooks(bookList);
    } catch (error) {
      console.error('Lỗi khi tải danh sách sách:', error);
      toast.error('Không thể tải danh sách sách');
    } finally {
      setLoadingBooks(false);
    }
  };

  const getBookPricing = (book) => {
    const originalPrice = Number(book.gia || book.gia_goc || book.donGia || 0);

    let discountPercent = Number(
      book.phanTramSale ??
      book.phan_tram_sale ??
      book.phan_tram_giam ??
      0
    );

    const campaignObj = book.chienDich || book.chien_dich;
    const campaignStatus = Number(campaignObj?.trang_thai ?? -1);

    if (discountPercent === 0 && campaignObj && campaignStatus === 1) {
      const maGiam = campaignObj.maGiamGias?.[0] || campaignObj.ma_giam_gias?.[0];
      if (maGiam?.phan_tram_giam) {
        discountPercent = Number(maGiam.phan_tram_giam);
      } else if (campaignObj.phan_tram_giam) {
        discountPercent = Number(campaignObj.phan_tram_giam);
      }
    }

    let finalPrice = originalPrice;
    if (book.giaBan && Number(book.giaBan) > 0) {
      finalPrice = Number(book.giaBan);
    } else if (discountPercent > 0) {
      finalPrice = Math.round(originalPrice * (1 - discountPercent / 100));
    }

    return {
      originalPrice,
      finalPrice,
      discountPercent
    };
  };

  const handleCustomerTypeChange = (type) => {
    setCustomerType(type);
    if (type === 'guest') {
      setFormCreate(prev => ({
        ...prev,
        ho_ten: 'Khách vãng lai',
        so_dien_thoai: '0900000000'
      }));
      setMemberInfo(null);
      setSearchPhone('');
    } else {
      setFormCreate(prev => ({
        ...prev,
        ho_ten: '',
        so_dien_thoai: ''
      }));
    }
  };

  const handleSearchMember = async () => {
    if (!searchPhone.trim()) {
      toast.error('Vui lòng nhập số điện thoại thành viên cần tìm!');
      return;
    }
    try {
      const res = AdminAPI.findCustomerByPhone ? await AdminAPI.findCustomerByPhone(searchPhone) : null;
      const customerData = res?.data || res;

      if (customerData && (customerData.khach_hang_id || customerData.id)) {
        setMemberInfo(customerData);
        setFormCreate(prev => ({
          ...prev,
          ho_ten: customerData.ten_khach_hang || customerData.ho_ten,
          so_dien_thoai: customerData.so_dien_thoai || searchPhone
        }));
        toast.success('Đã tìm thấy thông tin thành viên!');
      } else {
        toast.error('Không tìm thấy thành viên với số điện thoại này!');
        setMemberInfo(null);
      }
    } catch (err) {
      console.error('Lỗi API tìm kiếm:', err.response?.data || err.message);
      toast.error('Lỗi khi tìm kiếm khách hàng');
      setMemberInfo(null);
    }
  };

  const handleAddBookToCreate = (book) => {
    const bookId = book.id || book.sach_id;
    const bookName = book.tenSach || book.ten_sach || 'Sách chưa đặt tên';
    const rawStock = book.so_luong_ton ?? book.soLuongTon ?? book.ton_kho;
    const hasStockLimit = rawStock !== undefined && rawStock !== null && rawStock !== '';
    const maxStock = hasStockLimit ? Number(rawStock) : Infinity;

    if (hasStockLimit && maxStock <= 0) {
      toast.error(`Sách "${bookName}" đã hết hàng trong kho!`);
      return;
    }

    const { finalPrice, originalPrice, discountPercent } = getBookPricing(book);

    setFormCreate((prev) => {
      const itemsList = prev.items || [];
      const existingIndex = itemsList.findIndex(item => item.sach_id === bookId);

      if (existingIndex > -1) {
        const currentQty = Number(itemsList[existingIndex].so_luong);
        const itemMax = itemsList[existingIndex].max_stock ?? maxStock;
        if (currentQty + 1 > itemMax) {
          toast.error(`Chỉ còn ${itemMax} cuốn "${bookName}" trong kho!`);
          return prev;
        }
        const updatedItems = [...itemsList];
        updatedItems[existingIndex] = {
          ...updatedItems[existingIndex],
          so_luong: currentQty + 1
        };
        return { ...prev, items: updatedItems };
      }

      return {
        ...prev,
        items: [
          ...itemsList,
          {
            sach_id: bookId,
            ten_sach: bookName,
            gia: finalPrice,
            gia_goc: originalPrice,
            giam_gia: discountPercent,
            so_luong: 1,
            max_stock: maxStock
          }
        ]
      };
    });

    toast.success(`Đã thêm "${bookName}"`);
  };

  const handleRemoveItem = (sach_id) => {
    setFormCreate(prev => ({
      ...prev,
      items: prev.items.filter(i => i.sach_id !== sach_id)
    }));
  };

  const handleQuantityChange = (sach_id, qty) => {
    const parsed = parseInt(qty, 10);
    if (Number.isNaN(parsed) || parsed < 1) return;

    setFormCreate(prev => ({
      ...prev,
      items: prev.items.map(i => {
        if (i.sach_id !== sach_id) return i;
        const limit = Number(i.max_stock ?? Infinity);
        if (parsed > limit) {
          toast.error(`Số lượng tối đa cho "${i.ten_sach}" là ${limit}`);
          return { ...i, so_luong: limit };
        }
        return { ...i, so_luong: parsed };
      })
    }));
  };

  const resetPosForm = () => {
    setCustomerType('guest');
    setMemberInfo(null);
    setSearchPhone('');
    setFormCreate({
      ho_ten: 'Khách vãng lai',
      so_dien_thoai: '0900000000',
      dia_chi: 'Mua tại cửa hàng',
      ghi_chu: 'Khách mua trực tiếp tại quầy',
      phuong_thuc_thanh_toan: 'COD',
      items: []
    });
    fetchBooks();
  };

  const handleStoreOrderSubmit = async (e) => {
    e.preventDefault();

    if (!formCreate.ho_ten || !formCreate.so_dien_thoai) {
      toast.error('Vui lòng điền thông tin khách hàng!');
      return;
    }
    if (formCreate.items.length === 0) {
      toast.error('Vui lòng chọn ít nhất một quyển sách cho đơn hàng!');
      return;
    }

    const totalAmount = formCreate.items.reduce((sum, i) => sum + i.gia * i.so_luong, 0);
    const paymentMethod = formCreate.phuong_thuc_thanh_toan || 'COD';

    setSubmitting(true);
    const payload = {
      tai_khoan_id: memberInfo?.tai_khoan_id || 5,
      ho_ten: formCreate.ho_ten,
      so_dien_thoai: formCreate.so_dien_thoai,
      dia_chi: formCreate.dia_chi,
      ghi_chu: formCreate.ghi_chu,
      phuong_thuc_thanh_toan: paymentMethod,
      loai_khach: customerType,
      items: formCreate.items.map(i => ({
        sach_id: i.sach_id || i.id,
        so_luong: Number(i.so_luong)
      }))
    };

    try {
      const res = await AdminAPI.createPosOrder(payload);
      const data = res?.data && typeof res.data === 'object' && !Array.isArray(res.data)
        ? res.data
        : res;

      if (data?.success === false) {
        toast.error(data?.message || 'Không thể tạo đơn hàng');
        return;
      }

      const inner = data?.data && typeof data.data === 'object' ? data.data : data;
      const createdOrderId =
        data?.don_hang_id ??
        data?.id ??
        inner?.don_hang_id ??
        inner?.id;

      const payableAmount =
        data?.thanh_tien ??
        data?.tong_tien ??
        inner?.thanh_tien ??
        inner?.tong_tien ??
        totalAmount;

      if (paymentMethod === 'TRANS') {
        if (!createdOrderId) {
          toast.error('Đã tạo đơn nhưng chưa nhận được mã đơn hàng để tạo QR');
          resetPosForm();
          return;
        }
        setQrModalData({
          orderId: createdOrderId,
          amount: Number(payableAmount || totalAmount)
        });
        toast.success(`Đã tạo đơn #${createdOrderId}. Vui lòng quét mã QR để thanh toán.`);
      } else {
        toast.success('Tạo đơn hàng tại quầy thành công!');
        resetPosForm();
      }
    } catch (err) {
      console.error('Lỗi API tạo đơn hàng:', err?.response?.data || err);
      toast.error(err?.response?.data?.message || err?.message || 'Lỗi khi tạo đơn hàng');
    } finally {
      setSubmitting(false);
    }
  };

  const totalAmount = formCreate.items.reduce((sum, i) => sum + i.gia * i.so_luong, 0);

  return (
    <div className="order-management" style={{ padding: '20px' }}>
      <div
        className="pos-modal"
        style={{
          maxWidth: '100%',
          margin: '0 auto',
          background: '#fff',
          borderRadius: '12px',
          padding: '24px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
        }}
      >
        <div
          className="pos-modal-header"
          style={{ marginBottom: '20px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}
        >
          <h3 style={{ fontSize: '18px', fontWeight: '600', margin: 0, color: '#1e293b' }}>
            🛒 Hệ thống Bán Hàng Tại Quầy (POS)
          </h3>
        </div>

        <form onSubmit={handleStoreOrderSubmit} className="pos-form">
          <div className="form-section" style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontWeight: '500', marginBottom: '8px' }}>Loại khách hàng</label>
            <div className="customer-type-group" style={{ display: 'flex', gap: '12px' }}>
              <button
                type="button"
                onClick={() => handleCustomerTypeChange('guest')}
                className={`customer-type-btn ${customerType === 'guest' ? 'active' : ''}`}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  border: '1px solid',
                  borderColor: customerType === 'guest' ? '#2563eb' : '#cbd5e1',
                  background: customerType === 'guest' ? '#2563eb' : '#fff',
                  color: customerType === 'guest' ? '#fff' : '#475569',
                  fontWeight: '600'
                }}
              >
                Khách vãng lai
              </button>
              <button
                type="button"
                onClick={() => handleCustomerTypeChange('member')}
                className={`customer-type-btn ${customerType === 'member' ? 'active' : ''}`}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  border: '1px solid',
                  borderColor: customerType === 'member' ? '#2563eb' : '#cbd5e1',
                  background: customerType === 'member' ? '#2563eb' : '#fff',
                  color: customerType === 'member' ? '#fff' : '#475569',
                  fontWeight: '600'
                }}
              >
                Khách thành viên
              </button>
            </div>
          </div>

          {customerType === 'member' && (
            <div
              className="member-search-box"
              style={{ marginBottom: '16px', background: '#f8fafc', padding: '12px', borderRadius: '8px' }}
            >
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', marginBottom: '6px' }}>
                Nhập số điện thoại thành viên
              </label>
              <div className="member-search-row" style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Nhập SĐT thành viên..."
                  value={searchPhone}
                  onChange={(e) => setSearchPhone(e.target.value)}
                  style={{ flex: 1, padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
                <button
                  type="button"
                  onClick={handleSearchMember}
                  className="btn btn-secondary"
                  style={{
                    padding: '8px 16px',
                    background: '#e2e8f0',
                    border: 'none',
                    borderRadius: '6px',
                    fontWeight: '500',
                    cursor: 'pointer'
                  }}
                >
                  Tìm kiếm
                </button>
              </div>
            </div>
          )}

          <div
            className="customer-grid"
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', marginBottom: '6px' }}>
                Tên khách hàng
              </label>
              <input
                type="text"
                required
                className="form-control"
                value={formCreate.ho_ten}
                onChange={(e) => setFormCreate({ ...formCreate, ho_ten: e.target.value })}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', marginBottom: '6px' }}>
                Số điện thoại
              </label>
              <input
                type="text"
                required
                className="form-control"
                value={formCreate.so_dien_thoai}
                onChange={(e) => setFormCreate({ ...formCreate, so_dien_thoai: e.target.value })}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
            </div>
          </div>

          <div className="form-section" style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontWeight: '500', marginBottom: '8px' }}>Phương thức thanh toán</label>
            <div style={{ display: 'flex', gap: '16px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="phuong_thuc_thanh_toan"
                  value="COD"
                  checked={formCreate.phuong_thuc_thanh_toan === 'COD'}
                  onChange={(e) => setFormCreate({ ...formCreate, phuong_thuc_thanh_toan: e.target.value })}
                />
                Tiền mặt
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="phuong_thuc_thanh_toan"
                  value="TRANS"
                  checked={formCreate.phuong_thuc_thanh_toan === 'TRANS'}
                  onChange={(e) => setFormCreate({ ...formCreate, phuong_thuc_thanh_toan: e.target.value })}
                />
                Chuyển khoản / QR
              </label>
            </div>
          </div>

          <div className="form-section" style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontWeight: '500', marginBottom: '8px' }}>Tìm và chọn sách mua nhanh</label>
            <div className="book-search-row" style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <div className="book-search-input" style={{ flex: 1 }}>
                <BookAutocomplete
                  books={books}
                  value=""
                  onChange={(bookId, selectedBook) => {
                    if (selectedBook) {
                      handleAddBookToCreate(selectedBook);
                    }
                  }}
                  placeholder="Nhập tên sách hoặc mã sách..."
                />
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  const inputEl = document.querySelector('input[placeholder*="Nhập tên sách"]');
                  fetchBooks(inputEl ? inputEl.value : '');
                }}
                style={{
                  padding: '8px 16px',
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Search size={14} /> Tìm kiếm
              </button>
            </div>

            <div
              className="book-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                gap: '12px',
                maxHeight: '240px',
                overflowY: 'auto',
                padding: '4px'
              }}
            >
              {loadingBooks ? (
                <div className="book-grid-message" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '20px' }}>
                  Đang tải danh sách sách...
                </div>
              ) : books.length === 0 ? (
                <div className="book-grid-message" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '20px' }}>
                  Chưa có dữ liệu sách.
                </div>
              ) : (
                books.map((b) => {
                  const bookId = b.id || b.sach_id;
                  const bookName = b.tenSach || b.ten_sach;
                  const { finalPrice, originalPrice, discountPercent } = getBookPricing(b);
                  const bookImage = b.anhBia || b.anh_bia || b.hinhAnh || b.hinh_anh || '';

                  return (
                    <div
                      key={bookId}
                      className="book-card"
                      onClick={() => handleAddBookToCreate(b)}
                      style={{
                        position: 'relative',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        padding: '8px',
                        textAlign: 'center',
                        cursor: 'pointer',
                        background: '#fff'
                      }}
                    >
                      {discountPercent > 0 && (
                        <span
                          style={{
                            position: 'absolute',
                            top: '4px',
                            right: '4px',
                            background: '#ef4444',
                            color: '#fff',
                            fontSize: '10px',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontWeight: 'bold',
                            zIndex: 2
                          }}
                        >
                          -{discountPercent}%
                        </span>
                      )}

                      {bookImage ? (
                        <img
                          src={bookImage}
                          alt={bookName}
                          className="book-image"
                          style={{ width: '60px', height: '80px', objectFit: 'cover', borderRadius: '4px', marginBottom: '6px' }}
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      ) : (
                        <div
                          className="book-image-placeholder"
                          style={{
                            width: '60px',
                            height: '80px',
                            background: '#f1f5f9',
                            margin: '0 auto 6px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '10px',
                            color: '#94a3b8'
                          }}
                        >
                          No Image
                        </div>
                      )}
                      <div
                        className="book-name"
                        style={{
                          fontSize: '12px',
                          fontWeight: '500',
                          height: '32px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical'
                        }}
                      >
                        {bookName}
                      </div>
                      <div className="book-price" style={{ marginTop: '4px' }}>
                        <span style={{ color: discountPercent > 0 ? '#ef4444' : '#2563eb', fontWeight: 'bold', fontSize: '13px' }}>
                          {finalPrice.toLocaleString()}đ
                        </span>
                        {discountPercent > 0 && (
                          <span style={{ fontSize: '11px', color: '#94a3b8', textDecoration: 'line-through', marginLeft: '4px' }}>
                            {originalPrice.toLocaleString()}đ
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="form-section" style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontWeight: '500', marginBottom: '8px' }}>Danh sách sản phẩm đã chọn</label>
            <table className="selected-book-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '8px 12px' }}>Tên sách</th>
                  <th style={{ padding: '8px 12px' }}>Đơn giá</th>
                  <th style={{ padding: '8px 12px', width: '90px' }}>Số lượng</th>
                  <th style={{ padding: '8px 12px' }}>Thành tiền</th>
                  <th style={{ padding: '8px 12px', width: '40px' }}></th>
                </tr>
              </thead>
              <tbody>
                {formCreate.items.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="empty-row" style={{ textAlign: 'center', padding: '20px', color: '#94a3b8' }}>
                      Chưa có sản phẩm nào được chọn.
                    </td>
                  </tr>
                ) : (
                  formCreate.items.map((item) => (
                    <tr key={item.sach_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '8px 12px', fontWeight: '500' }}>{item.ten_sach}</td>
                      <td style={{ padding: '8px 12px' }}>
                        <span>{Number(item.gia).toLocaleString()}đ</span>
                        {item.giam_gia > 0 && (
                          <span style={{ fontSize: '11px', color: '#ef4444', marginLeft: '4px' }}>(-{item.giam_gia}%)</span>
                        )}
                      </td>
                      <td style={{ padding: '8px 12px' }}>
                        <input
                          type="number"
                          min="1"
                          value={item.so_luong}
                          onChange={(e) => handleQuantityChange(item.sach_id, e.target.value)}
                          className="qty-input"
                          style={{ width: '50px', padding: '4px', textAlign: 'center', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                      </td>
                      <td style={{ padding: '8px 12px', fontWeight: '600', color: '#2563eb' }}>
                        {Number(item.gia * item.so_luong).toLocaleString()}đ
                      </td>
                      <td style={{ padding: '8px 12px' }}>
                        <button
                          type="button"
                          className="remove-btn"
                          onClick={() => handleRemoveItem(item.sach_id)}
                          style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div
            className="pos-footer"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '1px solid #e2e8f0',
              paddingTop: '16px'
            }}
          >
            <div className="total-money" style={{ fontSize: '15px', color: '#475569' }}>
              Tổng tiền:{' '}
              <span style={{ fontSize: '20px', fontWeight: '700', color: '#2563eb', marginLeft: '8px' }}>
                {totalAmount.toLocaleString()}đ
              </span>
            </div>
            <div className="footer-actions">
              <button
                type="submit"
                disabled={submitting || formCreate.items.length === 0}
                className="btn btn-primary"
                style={{
                  padding: '10px 24px',
                  borderRadius: '6px',
                  background: formCreate.items.length === 0 ? '#cbd5e1' : '#2563eb',
                  color: '#fff',
                  border: 'none',
                  fontWeight: '600',
                  cursor: formCreate.items.length === 0 ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                {submitting ? <Loader size={16} className="ds-spin" /> : <CheckCircle size={16} />}
                Xác nhận tạo đơn
              </button>
            </div>
          </div>
        </form>
      </div>

      {qrModalData && (
        <StaffQrModal
          orderId={qrModalData.orderId}
          amount={qrModalData.amount}
          onClose={() => {
            setQrModalData(null);
            resetPosForm();
          }}
          onCompleted={() => {
            setQrModalData(null);
            resetPosForm();
          }}
        />
      )}
    </div>
  );
};

export default StaffSales;