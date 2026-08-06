import React, { useState, useEffect } from 'react';
import {
  ShoppingCart, Search, Eye, Filter,
  CreditCard, MapPin, Phone, User, X,
  Clock, CheckCircle, Truck, XCircle, Plus, Trash2, Tag
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AdminAPI } from '../../services/adminService';
import toast from 'react-hot-toast';
import BookAutocomplete from './book';
import '../../styles/order.css';

const StatusBadge = ({ status }) => {
  const configs = {
    'CHỜ_XÁC_NHẬN': { color: '#f59e0b', bg: '#fffbeb', icon: Clock, label: 'Chờ xác nhận' },
    'ĐANG_GIAO_HÀNG': { color: '#3b82f6', bg: '#eff6ff', icon: Truck, label: 'Đang giao hàng' },
    'ĐÃ_GIAO_HÀNG': { color: '#10b981', bg: '#ecfdf5', icon: CheckCircle, label: 'Đã hoàn thành' },
    'ĐÃ_HỦY': { color: '#ef4444', bg: '#fef2f2', icon: XCircle, label: 'Đã hủy' }
  };

  const config = configs[status] || { color: '#64748b', bg: '#f8fafc', icon: Clock, label: status || 'Không xác định' };
  const Icon = config.icon;

  return (
    <span className="ds-badge" style={{ color: config.color, backgroundColor: config.bg, padding: '4px 8px', borderRadius: '4px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
      <Icon size={14} /> {config.label}
    </span>
  );
};

const OrderManagement = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  // State cho Modal Tạo đơn tại quầy
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [books, setBooks] = useState([]);
  const [loadingBooks, setLoadingBooks] = useState(false);
  // Quản lý loại khách hàng và form dữ liệu
  const [customerType, setCustomerType] = useState('guest');
  const [searchPhone, setSearchPhone] = useState('');
  const [memberInfo, setMemberInfo] = useState(null);
  const [formCreate, setFormCreate] = useState({
    ho_ten: '',
    so_dien_thoai: '',
    dia_chi: 'Mua tại cửa hàng',
    ghi_chu: 'Khách mua trực tiếp tại quầy',
    phuong_thuc_thanh_toan: 'COD',
    items: []
  });

  useEffect(() => {
    fetchOrders();
    fetchBooks();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const data = await AdminAPI.getOrders();
      setOrders(data || []);
    } catch (err) {
      toast.error('Lỗi tải danh sách đơn hàng');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchOrder = async () => {
    if (!searchTerm.trim()) {
      fetchOrders();
      return;
    }

    try {
      setLoading(true);
      const res = await AdminAPI.searchOrders(searchTerm.trim());
      const data = res?.data?.data ?? res?.data ?? res ?? [];
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Search Error:", err);
      toast.error("Không tìm thấy đơn hàng");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  // Tải danh sách sách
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
      if (bookList.length > 0) {
        // console.log("👉 Chi tiết 1 cuốn sách mẫu:", bookList[0]);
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
    const originalPrice = Number(book.gia || book.gia_goc || book.don_gia || 0);
    let discountPercent = 0;
    const campaign = book.chienDich || book.chien_dich;
    if (campaign && Number(campaign.trang_thai) === 1) {
      const maGiamList = campaign.ma_giam_gias || campaign.maGiamGias || [];
      if (maGiamList.length > 0) {
        discountPercent = Number(maGiamList[0].phan_tram_giam || maGiamList[0].giam_gia || 0);
      } else if (campaign.phan_tram_giam) {
        discountPercent = Number(campaign.phan_tram_giam);
      }
    }
    if (discountPercent === 0 && (book.phan_tram_sale || book.phan_tram_giam)) {
      discountPercent = Number(book.phan_tram_sale || book.phan_tram_giam);
    }
    let finalPrice = originalPrice;
    if (discountPercent > 0) {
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
      toast.error('Lỗi khi tìm kiếm khách hàng');
      setMemberInfo(null);
    }
  };

  const handleOpenDetail = async (order) => {
    try {
      const data = await AdminAPI.getOrderById(order.don_hang_id);
      setSelectedOrder(data);
      setShowModal(true);
    } catch (err) {
      toast.error("Không tải được chi tiết đơn hàng");
    }
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      await AdminAPI.updateOrderStatus(orderId, { trang_thai: newStatus });
      toast.success('Cập nhật trạng thái thành công');
      fetchOrders();
    } catch (err) {
      toast.error('Lỗi cập nhật trạng thái');
    }
  };

  const handleAddBookToCreate = (book) => {
    const bookId = book.id || book.sach_id; 
    const bookName = book.tenSach || book.ten_sach; 
    const { finalPrice, originalPrice, discountPercent } = getBookPricing(book);

    setFormCreate((prev) => {
      const itemsList = prev.items || [];
      const existingIndex = itemsList.findIndex(item => item.sach_id === bookId);
      
      if (existingIndex > -1) {
        const updatedItems = [...itemsList];
        updatedItems[existingIndex] = {
          ...updatedItems[existingIndex],
          so_luong: Number(updatedItems[existingIndex].so_luong) + 1
        };
        return { ...prev, items: updatedItems };
      } else {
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
              so_luong: 1
            }
          ]
        };
      }
    });
  };

  const handleRemoveItem = (sach_id) => {
    setFormCreate(prev => ({
      ...prev,
      items: prev.items.filter(i => i.sach_id !== sach_id)
    }));
  };

  const handleQuantityChange = (sach_id, qty) => {
    const q = parseInt(qty) || 1;
    setFormCreate(prev => ({
      ...prev,
      items: prev.items.map(i => i.sach_id === sach_id ? { ...i, so_luong: q } : i)
    }));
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

    const payload = {
      tai_khoan_id: memberInfo?.tai_khoan_id || 5,
      ho_ten: formCreate.ho_ten,
      so_dien_thoai: formCreate.so_dien_thoai,
      dia_chi: formCreate.dia_chi,
      ghi_chu: formCreate.ghi_chu,
      phuong_thuc_thanh_toan: formCreate.phuong_thuc_thanh_toan || 'COD',
      loai_khach: customerType,
      items: formCreate.items.map(i => ({
        sach_id: i.sach_id, 
        so_luong: Number(i.so_luong) 
      }))
    };

    try {
      await AdminAPI.createPosOrder(payload);
      toast.success('Tạo đơn hàng tại quầy thành công!');
      setShowCreateModal(false);
      setCustomerType('guest');
      setFormCreate({ ho_ten: '', so_dien_thoai: '', dia_chi: 'Mua tại cửa hàng', ghi_chu: 'Khách mua trực tiếp tại quầy', phuong_thuc_thanh_toan: 'COD', items: [] });
      fetchOrders();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Lỗi khi tạo đơn hàng');
    }
  };

  return (
    <div className="order-management animate-in">
      <header className="order-header">
        <div className="order-header-left">
          <h3>Quản lý Đơn hàng</h3>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div style={{ position: "relative", width: "300px" }}>
            <Search size={18} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#888" }} />
            <input
              type="text"
              placeholder="Nhập mã đơn hoặc SĐT..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleSearchOrder(); }}
              className="form-control"
              style={{ paddingLeft: "38px" }}
            />
          </div>
          <button className="btn btn-secondary" onClick={handleSearchOrder}>
            <Search size={15} /> Tìm
          </button>
          <button className="btn btn-outline" onClick={() => { setSearchTerm(""); fetchOrders(); }}>
            Làm mới
          </button>
          <button
            onClick={() => {
              setShowCreateModal(true);
              handleCustomerTypeChange("guest");
            }}
            className="btn btn-primary create-order-btn"
          >
            <Plus size={16} /> Tạo đơn tại quầy
          </button>
        </div>
      </header>

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th className="id-column">ID</th>
              <th>Khách hàng</th>
              <th>Ngày đặt</th>
              <th>Tổng tiền</th>
              <th className="text-center">Số lượng</th>
              <th className="text-center">Trạng thái</th>
              <th className="text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [1, 2, 3].map((i) => (
                <tr key={i}>
                  <td colSpan="7" className="loading-cell">
                    <div className="skeleton order-skeleton"></div>
                  </td>
                </tr>
              ))
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan="7">
                  <div className="empty-state">
                    <ShoppingCart className="empty-state-icon" />
                    <p>Chưa có đơn hàng nào.</p>
                  </div>
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order?.don_hang_id}>
                  <td className="order-id">#{order?.don_hang_id}</td>
                  <td>
                    <div className="customer-name">{order?.khach_hang?.ten_khach_hang || order?.ten_nguoi_nhan}</div>
                    <div className="customer-phone">{order?.sdt_nguoi_nhan}</div>
                  </td>
                  <td className="order-date">
                    {order?.ngay_tao ? new Date(order.ngay_tao).toLocaleDateString("vi-VN") : "—"}
                  </td>
                  <td>
                    <div className="order-total">
                      {Number(order?.thanh_tien ?? order?.tong_tien ?? 0).toLocaleString()}đ
                    </div>
                  </td>
                  <td className="text-center">{order?.so_luong_sach || 0}</td>
                  <td className="text-center">
                    <StatusBadge status={order?.trang_thai} />
                  </td>
                  <td className="text-center order-actions">
                    <button onClick={() => handleOpenDetail(order)} className="btn btn-secondary detail-btn" title="Xem chi tiết">
                      <Eye size={14} />
                    </button>
                    {order?.trang_thai === "CHỜ_XÁC_NHẬN" && (
                      <button onClick={() => handleUpdateStatus(order.don_hang_id, "ĐANG_GIAO_HÀNG")} className="ds-btn ds-btn-success action-btn">
                        Xác nhận
                      </button>
                    )}
                    {order?.trang_thai === "ĐANG_GIAO_HÀNG" && (
                      <button onClick={() => handleUpdateStatus(order.don_hang_id, "ĐÃ_GIAO_HÀNG")} className="ds-btn ds-btn-primary action-btn">
                        Hoàn thành
                      </button>
                    )}
                    {order?.trang_thai === "CHỜ_XÁC_NHẬN" && (
                      <button onClick={() => handleUpdateStatus(order.don_hang_id, "ĐÃ_HỦY")} className="ds-btn ds-btn-danger action-btn">
                        Hủy
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Tạo đơn hàng tại quầy (POS) */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="pos-modal-overlay">
            <motion.div className="pos-modal" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
              <div className="pos-modal-header">
                <h3>Tạo đơn hàng tại quầy (POS)</h3>
                <button onClick={() => setShowCreateModal(false)} className="pos-close-btn"><X size={18} /></button>
              </div>

              <form onSubmit={handleStoreOrderSubmit} className="pos-form">
                <div className="form-section">
                  <label>Loại khách hàng</label>
                  <div className="customer-type-group">
                    <button type="button" onClick={() => handleCustomerTypeChange("guest")} className={`customer-type-btn ${customerType === "guest" ? "active" : ""}`}>
                      Khách vãng lai
                    </button>
                    <button type="button" onClick={() => handleCustomerTypeChange("member")} className={`customer-type-btn ${customerType === "member" ? "active" : ""}`}>
                      Khách thành viên
                    </button>
                  </div>
                </div>

                {customerType === "member" && (
                  <div className="member-search-box">
                    <label>Nhập số điện thoại thành viên</label>
                    <div className="member-search-row">
                      <input type="text" className="form-control" placeholder="Nhập SĐT thành viên..." value={searchPhone} onChange={(e) => setSearchPhone(e.target.value)} />
                      <button type="button" onClick={handleSearchMember} className="btn btn-secondary">Tìm kiếm</button>
                    </div>
                  </div>
                )}

                <div className="customer-grid">
                  <div>
                    <label>Tên khách hàng</label>
                    <input type="text" required className="form-control" value={formCreate.ho_ten} onChange={(e) => setFormCreate({ ...formCreate, ho_ten: e.target.value })} />
                  </div>
                  <div>
                    <label>Số điện thoại</label>
                    <input type="text" required className="form-control" value={formCreate.so_dien_thoai} onChange={(e) => setFormCreate({ ...formCreate, so_dien_thoai: e.target.value })} />
                  </div>
                </div>

                {/* Phương thức thanh toán tại quầy */}
                <div className="form-section">
                  <label>Phương thức thanh toán</label>
                  <div style={{ display: 'flex', gap: '16px', marginTop: '6px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                      <input type="radio" name="phuong_thuc_thanh_toan" value="COD" checked={formCreate.phuong_thuc_thanh_toan === 'COD'} onChange={(e) => setFormCreate({ ...formCreate, phuong_thuc_thanh_toan: e.target.value })} />
                      Tiền mặt
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                      <input type="radio" name="phuong_thuc_thanh_toan" value="TRANS" checked={formCreate.phuong_thuc_thanh_toan === 'TRANS'} onChange={(e) => setFormCreate({ ...formCreate, phuong_thuc_thanh_toan: e.target.value })} />
                      Chuyển khoản / QR
                    </label>
                  </div>
                </div>

                <div className="form-section">
                  <label>Tìm và chọn sách mua nhanh</label>
                  <div className="book-search-row">
                    <div className="book-search-input">
                      <BookAutocomplete books={books} value="" onChange={(bookId, selectedBook) => { if (selectedBook) handleAddBookToCreate(selectedBook); }} placeholder="Nhập tên sách hoặc mã sách..." />
                    </div>
                  </div>
                  <div className="book-grid">
                    {loadingBooks ? (
                      <div className="book-grid-message">Đang tải danh sách sách...</div>
                    ) : books.length === 0 ? (
                      <div className="book-grid-message">Chưa có dữ liệu sách.</div>
                    ) : (
                      books.map((b) => {
                        const bookId = b.sach_id || b.id;
                        const bookName = b.ten_sach || b.tenSach;
                        const { finalPrice, originalPrice, discountPercent } = getBookPricing(b);
                        const bookImage = b.anh_bia || b.hinh_anh || b.anhBia || b.hinhAnh || "";

                        return (
                          <div key={bookId} className="book-card" onClick={() => handleAddBookToCreate(b)} style={{ position: 'relative' }}>
                            {discountPercent > 0 && (
                              <span style={{ position: 'absolute', top: '4px', right: '4px', background: '#ef4444', color: '#fff', fontSize: '10px', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold', zIndex: 2 }}>
                                -{discountPercent}%
                              </span>
                            )}
                            {bookImage ? (
                              <img src={bookImage} alt={bookName} className="book-image" onError={(e) => { e.target.style.display = "none"; }} />
                            ) : (
                              <div className="book-image-placeholder">No Image</div>
                            )}
                            <div className="book-name">{bookName}</div>
                            <div className="book-price">
                              <span style={{ color: discountPercent > 0 ? '#ef4444' : '#2563eb', fontWeight: 'bold' }}>{finalPrice.toLocaleString()}đ</span>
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

                <div className="form-section">
                  <label>Danh sách sản phẩm đã chọn</label>
                  <table className="selected-book-table">
                    <thead>
                      <tr>
                        <th>Tên sách</th>
                        <th>Đơn giá</th>
                        <th>Số lượng</th>
                        <th>Thành tiền</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {formCreate.items.length === 0 ? (
                        <tr><td colSpan="5" className="empty-row">Chưa có sản phẩm nào được chọn.</td></tr>
                      ) : (
                        formCreate.items.map((item) => (
                          <tr key={item.sach_id}>
                            <td>{item.ten_sach}</td>
                            <td>
                              <span>{Number(item.gia).toLocaleString()}đ</span>
                              {item.giam_gia > 0 && <span style={{ fontSize: '11px', color: '#ef4444', marginLeft: '4px' }}>(-{item.giam_gia}%)</span>}
                            </td>
                            <td>
                              <input type="number" min="1" value={item.so_luong} onChange={(e) => handleQuantityChange(item.sach_id, e.target.value)} className="qty-input" />
                            </td>
                            <td className="money">{Number(item.gia * item.so_luong).toLocaleString()}đ</td>
                            <td>
                              <button type="button" className="remove-btn" onClick={() => handleRemoveItem(item.sach_id)}><Trash2 size={16} /></button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="pos-footer">
                  <div className="total-money">
                    Tổng tiền: <span>{formCreate.items.reduce((sum, i) => sum + i.gia * i.so_luong, 0).toLocaleString()}đ</span>
                  </div>
                  <div className="footer-actions">
                    <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Hủy</button>
                    <button type="submit" className="btn btn-primary">Xác nhận tạo đơn</button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Chi tiết hóa đơn */}
      <AnimatePresence>
        {showModal && selectedOrder && (
          <div className="invoice-overlay">
            <motion.div className="invoice-modal" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
              <button className="invoice-close" onClick={() => setShowModal(false)}><X size={22} /></button>
              <h2 className="invoice-title">CHI TIẾT HÓA ĐƠN</h2>
              <div className="invoice-info">
                <div><strong>Mã đơn:</strong> #{selectedOrder.don_hang_id}</div>
                <div><strong>Ngày tạo:</strong> {selectedOrder.ngay_tao ? new Date(selectedOrder.ngay_tao).toLocaleString("vi-VN") : ""}</div>
                <div><strong>Khách hàng:</strong> {selectedOrder.ten_nguoi_nhan || selectedOrder.khach_hang?.ten_khach_hang}</div>
                <div><strong>SĐT:</strong> {selectedOrder.sdt_nguoi_nhan}</div>
                <div className="invoice-full"><strong>Địa chỉ:</strong> {selectedOrder.dia_chi_giao_hang}</div>
                <div><strong>Trạng thái:</strong> <StatusBadge status={selectedOrder.trang_thai} /></div>
                <div><strong>Thanh toán:</strong> {selectedOrder.thanhtoan?.phuong_thuc_id === 1 ? "COD" : "Chuyển khoản"}</div>
              </div>
              <table className="invoice-table">
                <thead>
                  <tr>
                    <th>STT</th>
                    <th>Tên sách</th>
                    <th>SL</th>
                    <th>Đơn giá</th>
                    <th>Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.chitiet?.map((item, index) => (
                    <tr key={item.don_hang_item_id}>
                      <td>{index + 1}</td>
                      <td>{item.sach?.ten_sach}</td>
                      <td>{item.so_luong}</td>
                      <td>{Number(item.don_gia).toLocaleString()}đ</td>
                      <td className="money">{Number(item.thanh_tien).toLocaleString()}đ</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="invoice-total">
                <span>Tổng thanh toán</span>
                <span className="invoice-total-money">{Number(selectedOrder.thanh_tien ?? selectedOrder.tong_tien).toLocaleString()}đ</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default OrderManagement;