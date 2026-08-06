import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { orderAPI } from '../../services/userService';
import { Package, Clock, XCircle, CheckCircle2, Loader, ChevronRight, Calendar, CreditCard, ExternalLink } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import '../../styles/design-system.css';
import './Orders.css';

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n || 0) + 'đ';
const fmtDate = (d) => {
  if (!d) return '';
  const dateOnly = d.includes('T') ? d.split('T')[0] : d.split(' ')[0];
  const parts = dateOnly.split('-');
  if (parts.length < 3) return d;
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
};

const StatusBadge = ({ status }) => {
  switch (status) {
    case 'CHỜ XÁC NHẬN': case 'CHỜ_XÁC_NHẬN': case 'CHỜ_LẤY_HÀNG': case 'cho_thanh_toan': case 'CHỜ_THANH_TOÁN':
      return <span className="ds-badge ds-badge-wait"><Clock size={11} /> Chờ xử lý</span>;
    case 'ĐANG_GIAO_HÀNG':
      return <span className="ds-badge ds-badge-info"><Package size={11} /> Đang giao</span>;
    case 'ĐÃ_GIAO_HÀNG':
      return <span className="ds-badge ds-badge-success"><CheckCircle2 size={11} /> Đã giao</span>;
    case 'ĐÃ_HỦY': case 'HỦY':
      return <span className="ds-badge ds-badge-danger"><XCircle size={11} /> Đã hủy</span>;
    default:
      return <span className="ds-badge ds-badge-wait">{status}</span>;
  }
};

const Orders = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelingId, setCancelingId] = useState(null);

  const fetchOrders = async () => {
    try {
      const res = await orderAPI.getOrders();
      const data = res?.data || res || [];
      setOrders(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Không thể tải danh sách đơn hàng.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Bạn có chắc muốn hủy đơn hàng này không?')) return;
    setCancelingId(orderId);
    try {
      await orderAPI.cancelOrder(orderId);
      toast.success('Hủy đơn hàng thành công');
      setOrders(prevOrders =>
        prevOrders.map(order =>
          order.don_hang_id === orderId
            ? { ...order, trang_thai: 'ĐÃ_HỦY' }
            : order
        )
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể hủy lúc này');
    } finally {
      setCancelingId(null);
    }
  };

  const handlePayNow = (order) => {
    const tempSessionId = 'DH' + order.don_hang_id;
    navigate('/payment-gateway', {
      state: {
        createdOrder: {
          don_hang_id: order.don_hang_id,
          temp_session_id: tempSessionId,
          so_tien: order.thanh_tien,
          ngay_tao: order.ngay_tao,
          noi_dung_ck: tempSessionId
        }
      }
    });
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate('/login'); return; }
    fetchOrders();
  }, [user, authLoading, navigate]);

  if (loading) return (
    <div className="ds-page ords-loading-wrap">
      <Loader size={38} className="ds-spin ords-spinner-color" />
    </div>
  );

  return (
    <div className="ds-page">
      <div className="ds-wrap">
        {orders.map(order => {
          const isCancelledOrder = order.trang_thai === 'ĐÃ_HỦY' || order.trang_thai === 'HỦY';
          const isValidStatus = (order.trang_thai === 'CHỜ XÁC NHẬN' || order.trang_thai === 'CHỜ_XÁC_NHẬN' || order.trang_thai === 'cho_thanh_toan' || order.trang_thai === 'CHỜ_THANH_TOÁN') && !isCancelledOrder;

          const isOnlinePayment = order.phuong_thuc_thanh_toan === 'ONLINE' || order.thanhtoan?.phuong_thuc_id === 2;
          
          // Trạng thái bảng ThanhToan: 0: Chờ thanh toán, 1: Đã thanh toán, 2: Đã hủy/Thất bại
          const payStatus = Number(order.thanhtoan?.trang_thai);

          // Hàm xác định Text và Màu hiển thị chính xác theo 3 trạng thái của bảng ThanhToan
          const getPaymentBadge = () => {
            if (isCancelledOrder || payStatus === 2) {
              return { label: 'Đã hủy', color: '#ef4444' };
            }
            if (payStatus === 1) {
              return { label: 'Đã thanh toán', color: '#10b981' };
            }
            // Mặc định payStatus === 0 hoặc CHỜ_THANH_TOÁN
            return { label: 'Chưa thanh toán', color: '#f59e0b' };
          };

          const paymentBadge = getPaymentBadge();

          // Chỉ cho phép "Thanh toán ngay" nếu là ONLINE + Đang chờ thanh toán (payStatus === 0) + Đơn chưa bị hủy
          const canPayNow = isOnlinePayment && payStatus === 0 && !isCancelledOrder;

          return (
            <div key={order.don_hang_id} className="ds-card ords-card">
              <div className="ords-card-hd">
                <div className="ords-card-id">
                  <span className="ords-id-label">Đơn hàng</span>
                  <span className="ords-id-val">#{order.don_hang_id}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <StatusBadge status={order.trang_thai} />
                </div>
              </div>

              <div className="ords-card-body">
                <div className="ords-info-grid">
                  <div className="ords-info-item">
                    <Calendar size={13} className="ords-ico" />
                    <span className="ords-info-label">Ngày đặt:</span>
                    <span className="ords-info-val">{fmtDate(order.ngay_tao)}</span>
                  </div>
                  <div className="ords-info-item">
                    <Package size={13} className="ords-ico" />
                    <span className="ords-info-label">Người nhận:</span>
                    <span className="ords-info-val">{order.ten_nguoi_nhan} · {order.sdt_nguoi_nhan}</span>
                  </div>
                  <div className="ords-info-item">
                    <CreditCard size={13} className="ords-ico" />
                    <span className="ords-info-label">Thanh toán:</span>
                    <span className="ords-info-val">
                      {order.thanhtoan?.phuong_thuc?.mo_ta || order.thanhtoan?.phuong_thuc?.ten || (isOnlinePayment ? 'Chuyển khoản QR' : 'Tiền mặt')}
                      {isOnlinePayment && (
                        <span style={{ marginLeft: '6px', fontSize: '11px', color: paymentBadge.color, fontWeight: 600 }}>
                          ({paymentBadge.label})
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="ords-card-ft">
                <div className="ords-total-wrap">
                  <span className="ords-total-label">Tổng cộng</span>
                  <span className="ords-total-val">{fmt(order.thanh_tien)}</span>
                </div>
                <div className="ords-actions-wrap" style={{ display: 'flex', gap: '8px' }}>
                  {/* Hiển thị nút Thanh toán ngay nếu trạng thái là 0 (Chờ thanh toán) */}
                  {canPayNow && (
                    <button
                      className="ds-btn-primary"
                      onClick={() => handlePayNow(order)}
                      style={{ padding: '6px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                    >
                      <ExternalLink size={13} /> Thanh toán ngay
                    </button>
                  )}

                  {isValidStatus && (
                    <button
                      className="ords-cancel-btn"
                      onClick={() => handleCancelOrder(order.don_hang_id)}
                      disabled={cancelingId === order.don_hang_id}
                    >
                      {cancelingId === order.don_hang_id ? <Loader size={14} className="ds-spin" /> : <XCircle size={14} />}
                      Hủy đơn
                    </button>
                  )}

                  <Link to={`/orders/${order.don_hang_id}`} className="ords-detail-btn">
                    Xem chi tiết <ChevronRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Orders;