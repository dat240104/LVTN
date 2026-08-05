  import React, { useState, useEffect } from 'react';
  import {
    ShoppingCart, Search, Eye, Filter,
    CreditCard, MapPin, Phone, User, X,
    Clock, CheckCircle, Truck, XCircle, Plus, Trash2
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
      'ĐÃ_GIAO_HÀNG': { color: '#10b981', bg: '#ecfdf5', icon: CheckCircle, label: 'Đã giao hàng' },
      'ĐÃ_HỦY': { color: '#ef4444', bg: '#fef2f2', icon: XCircle, label: 'Đã hủy' }
    };

    const config = configs[status] || { color: '#64748b', bg: '#f8fafc', icon: Clock, label: status || 'Không xác định' };
    const Icon = config.icon;

    return (
      <span className="ds-badge" style={{ color: config.color, backgroundColor: config.bg }}>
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

          console.log("========== SEARCH ORDER ==========");
          console.log("Search term:", searchTerm);
          console.log("API:", `/donhang/search?keyword=${searchTerm.trim()}`);

          const res = await AdminAPI.searchOrders(searchTerm.trim());

          console.log("Response:", res);

          const data =
              res?.data?.data ??
              res?.data ??
              res ??
              [];

          console.log("Orders:", data);

          setOrders(Array.isArray(data) ? data : []);
      } catch (err) {
          console.error("Search Error:", err);
          console.error("Response:", err.response?.data);
          toast.error("Không tìm thấy đơn hàng");
          setOrders([]);
      } finally {
          setLoading(false);
      }
  };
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
    const handleCustomerTypeChange = (type) => {
      setCustomerType(type);
      if (type === 'guest') {
        setFormCreate(prev => ({
          ...prev,
          ho_ten: 'Khách vãng lai',
          so_dien_thoai: '' 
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
      const bookId = book.id; 
      const bookName = book.tenSach; 
      const bookPrice = Number(book.gia) || 0;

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
                gia: bookPrice,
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

      // 1. Bắt buộc kiểm tra thông tin form trước
      if (!formCreate.ho_ten || !formCreate.so_dien_thoai) {
        toast.error('Vui lòng điền thông tin khách hàng!');
        return;
      }
      if (formCreate.items.length === 0) {
        toast.error('Vui lòng chọn ít nhất một quyển sách cho đơn hàng!');
        return;
      }

      // 2. Chuẩn bị Payload gửi đi
      const payload = {
        tai_khoan_id: memberInfo?.tai_khoan_id || 5,
        ho_ten: formCreate.ho_ten,
        so_dien_thoai: formCreate.so_dien_thoai,
        dia_chi: formCreate.dia_chi,
        ghi_chu: formCreate.ghi_chu,
        phuong_thuc_thanh_toan: 'COD',
        loai_khach: customerType,
        items: formCreate.items.map(i => ({
          // Thử lần lượt các tên trường ID phổ biến, nếu không có sẽ lấy undefined
          sach_id: i.sach_id || i.id || i.ma_sach, 
          so_luong: Number(i.so_luong) 
        }))
      };

      // ================= DEBUG LOGS CHI TIẾT =================
      console.group("🚀 [DEBUG CHI TIẾT] Tạo đơn hàng tại quầy (POS)");
      console.log("1. Loại khách hàng:", customerType);
      console.log("2. Raw items trong formCreate.items:", formCreate.items);
      
      console.log("3. So sánh tên thuộc tính ID của từng Item:");
      formCreate.items.forEach((item, index) => {
        console.log(`   👉 Item [${index}]:`, item);
        console.log(`      - Các keys hiện có trong item:`, Object.keys(item));
        console.log(`      - item.sach_id  :`, item.sach_id);
        console.log(`      - item.id       :`, item.id);
        console.log(`      - item.ma_sach  :`, item.ma_sach);
      });

      console.log("4. Payload CHÍNH XÁC sẽ gửi lên API:", payload);
      console.groupEnd();
      // =======================================================
      try {
        const response = await AdminAPI.createPosOrder(payload);
        
        console.log("5. [DEBUG] Phản hồi thành công từ API:", response);
   
        toast.success('Tạo đơn hàng tại quầy thành công!');
        setShowCreateModal(false);
        setCustomerType('guest');
        setFormCreate({ ho_ten: '', so_dien_thoai: '', dia_chi: 'Mua tại cửa hàng', ghi_chu: 'Khách mua trực tiếp tại quầy', items: [] });
        fetchOrders();
      } catch (err) {
        console.error("❌ [DEBUG] Lỗi API tạo đơn hàng:", err);
        if (err?.response) {
          console.error("Dữ liệu lỗi từ server:", err.response.data);
        }
        toast.error(err?.response?.data?.message || 'Lỗi khi tạo đơn hàng');
      }
    };
  const filteredOrders = orders;
    return (
      <div className="order-management animate-in">
        <header className="order-header">
          <div className="order-header-left">
            <h3>Quản lý Đơn hàng</h3>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}
          >
            <div
              style={{
                position: "relative",
                width: "300px"
              }}
            >
              <Search
                size={18}
                style={{
                  position: "absolute",
                  left: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#888"
                }}
              />
              <input
                type="text"
                placeholder="Nhập mã đơn hoặc SĐT..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSearchOrder();
                  }
                }}
                className="form-control"
                style={{ paddingLeft: "38px" }}
              />
            </div>
            <button
              className="btn btn-secondary"
              onClick={handleSearchOrder}
            >
              <Search size={15} />
              Tìm
            </button>
            <button
              className="btn btn-outline"
              onClick={() => {
                setSearchTerm("");
                fetchOrders();
              }}
            >
              Làm mới
            </button>
            <button
              onClick={() => {
                setShowCreateModal(true);
                handleCustomerTypeChange("guest");
              }}
              className="btn btn-primary create-order-btn"
            >
              <Plus size={16} />
              Tạo đơn tại quầy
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
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="7">
                    <div className="empty-state">
                      <ShoppingCart className="empty-state-icon" />
                      <p>Chưa có đơn hàng nào.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order?.don_hang_id}>
                    <td className="order-id">
                      #{order?.don_hang_id}
                    </td>

                    <td>
                      <div className="customer-name">
                        {order?.khach_hang?.ten_khach_hang ||
                          order?.ten_nguoi_nhan}
                      </div>

                      <div className="customer-phone">
                        {order?.sdt_nguoi_nhan}
                      </div>
                    </td>

                    <td className="order-date">
                      {order?.ngay_tao
                        ? new Date(order.ngay_tao).toLocaleDateString("vi-VN")
                        : "—"}
                    </td>
                    <td>
                      <div className="order-total">
                      {
                      Number(
                        order?.tong_tien ??
                        order?.thanh_tien ??
                        0
                      ).toLocaleString()
                      }đ
                      </div>
                      </td>
                    <td className="text-center">
                      {order?.so_luong_sach || 0}
                    </td>

                    <td className="text-center">
                      <StatusBadge status={order?.trang_thai} />
                    </td>

                    <td className="text-center order-actions">
                      <button
                        onClick={() => handleOpenDetail(order)}
                        className="btn btn-secondary detail-btn"
                        title="Xem chi tiết"
                      >
                        <Eye size={14} />
                      </button>

                      {order?.trang_thai === "CHỜ_XÁC_NHẬN" && (
                        <button
                          onClick={() =>
                            handleUpdateStatus(
                              order.don_hang_id,
                              "ĐANG_GIAO_HÀNG"
                            )
                          }
                          className="ds-btn ds-btn-success action-btn"
                        >
                          Xác nhận
                        </button>
                      )}

                      {order?.trang_thai === "ĐANG_GIAO_HÀNG" && (
                        <button
                          onClick={() =>
                            handleUpdateStatus(
                              order.don_hang_id,
                              "ĐÃ_GIAO_HÀNG"
                            )
                          }
                          className="ds-btn ds-btn-primary action-btn"
                        >
                          Hoàn thành
                        </button>
                      )}

                      {order?.trang_thai === "CHỜ_XÁC_NHẬN" && (
                        <button
                          onClick={() =>
                            handleUpdateStatus(
                              order.don_hang_id,
                              "ĐÃ_HỦY"
                            )
                          }
                          className="ds-btn ds-btn-danger action-btn"
                        >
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
              <motion.div
                className="pos-modal"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
              >
                {/* Header */}
                <div className="pos-modal-header">
                  <h3>Tạo đơn hàng tại quầy (POS)</h3>
                  <button
                    onClick={() => setShowCreateModal(false)}
                    className="pos-close-btn"
                  >
                    <X size={18} />
                  </button>
                </div>
                {/* Form */}
                <form
                  onSubmit={handleStoreOrderSubmit}
                  className="pos-form"
                >
                  {/* Chọn loại khách */}
                  <div className="form-section">
                    <label>Loại khách hàng</label>
                    <div className="customer-type-group">
                      <button
                        type="button"
                        onClick={() => handleCustomerTypeChange("guest")}
                        className={`customer-type-btn ${
                          customerType === "guest" ? "active" : ""
                        }`}
                      >
                        Khách vãng lai
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCustomerTypeChange("member")}
                        className={`customer-type-btn ${
                          customerType === "member" ? "active" : ""
                        }`}
                      >
                        Khách thành viên
                      </button>
                    </div>
                  </div>
                  {/* Thành viên */}
                  {customerType === "member" && (
                    <div className="member-search-box">
                      <label>Nhập số điện thoại thành viên</label>
                      <div className="member-search-row">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Nhập SĐT thành viên..."
                          value={searchPhone}
                          onChange={(e) => setSearchPhone(e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={handleSearchMember}
                          className="btn btn-secondary"
                        >
                          Tìm kiếm
                        </button>
                      </div>
                    </div>
                  )}
                  {/* Thông tin khách */}
                  <div className="customer-grid">
                    <div>
                      <label>Tên khách hàng</label>
                      <input
                          type="text"
                          required
                          className="form-control"
                          value={formCreate.ho_ten}
                          onChange={(e)=>
                              setFormCreate({
                                  ...formCreate,
                                  ho_ten:e.target.value
                              })
                          }
                      />
                    </div>
                    <div>
                      <label>Số điện thoại</label>
                      <input
                          type="text"
                          required
                          className="form-control"
                          value={formCreate.so_dien_thoai}
                          onChange={(e)=>
                              setFormCreate({
                                  ...formCreate,
                                  so_dien_thoai:e.target.value
                              })
                          }
                      />
                    </div>
                  </div>
                  {/* Chọn sách */}
                  <div className="form-section">
                    <label>Tìm và chọn sách mua nhanh</label>
                    <div className="book-search-row">
                      <div className="book-search-input">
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
                          const inputEl = document.querySelector(
                            'input[placeholder*="Nhập tên sách"]'
                          );

                          fetchBooks(inputEl ? inputEl.value : "");
                        }}
                      >
                        <Search size={14} />
                        Tìm kiếm
                      </button>
                    </div>
                    <div className="book-grid">
                      {loadingBooks ? (
                        <div className="book-grid-message">
                          Đang tải danh sách sách...
                        </div>
                      ) : books.length === 0 ? (
                        <div className="book-grid-message">
                          Chưa có dữ liệu sách.
                        </div>
                      ) : (
                        books.map((b) => {
                          const bookId = b.id || b.sach_id;
                          const bookName = b.tenSach || b.ten_sach;
                          const bookPrice = Number(b.gia || b.gia_ban || 0);
                          const bookImage =
                            b.anhBia ||
                            b.anh_bia ||
                            b.hinhAnh ||
                            b.hinh_anh ||
                            b.image ||
                            "";
                          return (
                            <div
                              key={bookId}
                              className="book-card"
                              onClick={() => handleAddBookToCreate(b)}
                            >
                              {bookImage ? (
                                <img
                                  src={bookImage}
                                  alt={bookName}
                                  className="book-image"
                                  onError={(e) => {
                                    e.target.style.display = "none";
                                  }}
                                />
                              ) : (
                                <div className="book-image-placeholder">
                                  No Image
                                </div>
                              )}
                              <div className="book-name">
                                {bookName}
                              </div>
                              <div className="book-price">
                                {bookPrice.toLocaleString()}đ
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                  {/* Danh sách sản phẩm */}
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
                          <tr>
                            <td colSpan="5" className="empty-row">
                              Chưa có sản phẩm nào được chọn.
                            </td>
                          </tr>
                        ) : (
                          formCreate.items.map((item) => (
                            <tr key={item.sach_id}>
                              <td>{item.ten_sach}</td>
                              <td>
                                {Number(item.gia).toLocaleString()}đ
                              </td>
                              <td>
                                <input
                                  type="number"
                                  min="1"
                                  value={item.so_luong}
                                  onChange={(e) =>
                                    handleQuantityChange(
                                      item.sach_id,
                                      e.target.value
                                    )
                                  }
                                  className="qty-input"
                                />
                              </td>
                              <td className="money">
                                {Number(
                                  item.gia * item.so_luong
                                ).toLocaleString()}
                                đ
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="remove-btn"
                                  onClick={() =>
                                    handleRemoveItem(item.sach_id)
                                  }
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
                  {/* Footer */}
                  <div className="pos-footer">
                    <div className="total-money">
                      Tổng tiền:
                      <span>
                        {formCreate.items
                          .reduce(
                            (sum, i) => sum + i.gia * i.so_luong,
                            0
                          )
                          .toLocaleString()}
                        đ
                      </span>
                    </div>
                    <div className="footer-actions">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setShowCreateModal(false)}
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        className="btn btn-primary"
                      >
                        Xác nhận tạo đơn
                      </button>
                    </div>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
        {/* ================= Modal Chi tiết hóa đơn ================= */}
        <AnimatePresence>
          {showModal && selectedOrder && (
            <div className="invoice-overlay">
              <motion.div
                className="invoice-modal"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
              >
                <button
                  className="invoice-close"
                  onClick={() => setShowModal(false)}
                >
                  <X size={22} />
                </button>
                <h2 className="invoice-title">
                  CHI TIẾT HÓA ĐƠN
                </h2>
                <div className="invoice-info">
                  <div>
                    <strong>Mã đơn:</strong> #{selectedOrder.don_hang_id}
                  </div>
                  <div>
                    <strong>Ngày tạo:</strong>{" "}
                    {selectedOrder.ngay_tao
                      ? new Date(selectedOrder.ngay_tao).toLocaleString("vi-VN")
                      : ""}
                  </div>
                  <div>
                    <strong>Khách hàng:</strong>{" "}
                    {selectedOrder.ten_nguoi_nhan ||
                      selectedOrder.khach_hang?.ten_khach_hang}
                  </div>
                  <div>
                    <strong>SĐT:</strong>{" "}
                    {selectedOrder.sdt_nguoi_nhan}
                  </div>
                  <div className="invoice-full">
                    <strong>Địa chỉ:</strong>{" "}
                    {selectedOrder.dia_chi_giao_hang}
                  </div>
                  <div>
                    <strong>Trạng thái:</strong>{" "}
                    <StatusBadge status={selectedOrder.trang_thai} />
                  </div>
                  <div>
                    <strong>Thanh toán:</strong>{" "}
                    {selectedOrder.thanhtoan?.phuong_thuc_id === 1
                      ? "COD"
                      : "Chuyển khoản"}
                  </div>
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
                        <td>
                          {Number(item.don_gia).toLocaleString()}đ
                          </td>
                        <td className="money">
                          {Number(item.thanh_tien).toLocaleString()}đ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="invoice-total">
                  <span>Tổng tiền</span>
                  <span className="invoice-total-money">
                    {Number(selectedOrder.tong_tien).toLocaleString()}đ
                  </span>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  export default OrderManagement;