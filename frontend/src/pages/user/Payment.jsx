import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { orderAPI } from '../../services/userService';
import { useCart } from '../../contexts/CartContext';
import { ShieldCheck, Copy, CheckCircle2, ArrowLeft, Loader2, QrCode, Clock } from 'lucide-react';
import './Payment.css';

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n) + 'đ';

const PaymentGateway = () => {
    const { state } = useLocation();
    const navigate = useNavigate();
    const { fetchCart } = useCart();
    const [copied, setCopied] = useState(false);
    const [createdOrder, setCreatedOrder] = useState(null);
    const [loadingInit, setLoadingInit] = useState(true);       
    const [timeLeft, setTimeLeft] = useState(180);
    const hasInitialized = useRef(false);

    useEffect(() => {
        // Kiểm tra an toàn: nếu không có state hoặc không có dữ liệu đơn hàng
        if (!state || (!state.orderPayload && !state.createdOrder)) {
            navigate('/', { replace: true });
            return;
        }

        if (state?.createdOrder) {
            setCreatedOrder(state.createdOrder);
            setLoadingInit(false);
        }

        if (hasInitialized.current) return;
        hasInitialized.current = true;

        const initOrder = async () => {
            if (state?.createdOrder) return;

            try {
                const res = await orderAPI.checkout(state.orderPayload);
                setCreatedOrder(res); 
                await fetchCart(); 
            } catch (err) {
                console.error("Chi tiết lỗi toàn bộ:", err);
                const errorMsg = err?.message || err?.error || 'Lỗi kết nối khởi tạo thanh toán';
                toast.error(errorMsg);
                navigate('/checkout');
            } finally {
                setLoadingInit(false);
            }
        };
        initOrder();
    }, [state, navigate, fetchCart]);
        const handleTimeoutAndRollback = async () => {
        try {
            // Lấy don_hang_id chính xác theo cấu trúc model mới của bạn
            const orderId = createdOrder?.don_hang_id || state?.createdOrder?.don_hang_id;
            if (orderId) {
                // Gọi API backend để tiến hành hoàn kho, xóa chi tiết và xóa đơn hàng
                await orderAPI.cancelExpiredOrder(orderId);
            }
        } catch (error) {
            console.error("Lỗi khi tự động rollback đơn hàng quá hạn:", error);
        } finally {
            toast.error("Đã hết thời gian thanh toán (3 phút). Đơn hàng đã tự động bị hủy và hoàn kho!");
            navigate('/checkout', { replace: true });
        }
    };
    // Đếm ngược thời gian giữ đơn hàng
        useEffect(() => {
        if (loadingInit) return;
        
        // Ưu tiên dùng temp_session_id hoặc don_hang_id làm key lưu deadline
        const sessionKey = createdOrder?.temp_session_id || createdOrder?.don_hang_id || 'general';
        const storageKey = `payment_deadline_${sessionKey}`;
        let deadline = localStorage.getItem(storageKey);
        const now = Date.now();

        if (!deadline) {
            deadline = now + 180 * 1000; // 3 phút
            localStorage.setItem(storageKey, deadline);
        }
        const distanceSec = Math.floor((parseInt(deadline, 10) - now) / 1000);

        if (distanceSec <= 0) {
            localStorage.removeItem(storageKey);
            setTimeLeft(0);

            // Gọi API hủy đơn và hoàn kho ở backend
            const handleTimeoutRollback = async () => {
                try {
                    // Lấy ID chính xác (ưu tiên don_hang_id hoặc temp_session_id)
                    const orderId = createdOrder?.don_hang_id || createdOrder?.temp_session_id;
                    if (orderId) {
                        await orderAPI.cancelExpiredOrder(orderId); // Gọi service API backend
                    }
                } catch (error) {
                    console.error("Lỗi khi tự động rollback đơn hàng:", error);
                } finally {
                    toast.error("Đã hết thời gian thanh toán (3 phút). Đơn hàng đã tự động bị hủy và hoàn kho!");
                    navigate('/checkout', { replace: true });
                }
            };

            handleTimeoutRollback();
            return;
        } else {
            setTimeLeft(distanceSec);
        }
    }, [loadingInit, createdOrder, navigate]);

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    // Polling tự động check tiền về qua SePay
    useEffect(() => {
        const sessionId = createdOrder?.temp_session_id || createdOrder?.don_hang_id;
        if (!sessionId) return;

        const intervalId = setInterval(async () => {
            try {
                const res = await orderAPI.checkPaymentStatus(sessionId);
                if (res && (res.is_paid || res.success)) {
                    clearInterval(intervalId);
                    localStorage.removeItem(`payment_deadline_${sessionId}`);
                    toast.success("Thanh toán thành công qua SePay!");
                    navigate('/confirm', { state: { orderId: res.don_hang_id || sessionId }, replace: true });
                }
            } catch (error) {
                console.error("Lỗi kiểm tra trạng thái thanh toán ngầm:", error);
            }
        }, 4000);

        return () => clearInterval(intervalId);
    }, [createdOrder, navigate]);

    if (!state || (!state.orderPayload && !state.createdOrder) || loadingInit) {
        return (
            <div className="pg-page" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column' }}>
                <Loader2 size={40} className="pg-spin" style={{ color: '#2563eb' }} />
                <span style={{ marginTop: '12px', fontSize: '15px', color: '#4b5563' }}>Đang khởi tạo mã QR thanh toán an toàn...</span>
            </div>
        );
    }

    const total = state?.total || createdOrder?.so_tien || 0;
    const noiDungChuyenKhoan = createdOrder?.noi_dung_ck || `${createdOrder?.temp_session_id || ''}`;
    const accountNumber = "107879317919";
    const accountName = "VO THAI ANH";
    const bankName = "VietinBank";

    const handleCopyText = (text) => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        toast.success("Đã sao chép nội dung!");
        setTimeout(() => setCopied(false), 2000);
    };

    const bankCode = "ICB"; 
    const sepayQrUrl = `https://img.vietqr.io/image/${bankCode}-${accountNumber}-compact2.png?amount=${total}&addInfo=${encodeURIComponent(noiDungChuyenKhoan)}&accountName=${encodeURIComponent(accountName)}`;

    return (
        <div className="pg-page">
            <div className="pg-container">
                <button className="pg-back-link" onClick={() => navigate('/checkout')}>
                    <ArrowLeft size={16} /> Quay lại trang thanh toán
                </button>

                <div className="pg-card-main">
                    <div className="pg-header">
                        <div className="pg-badge"><ShieldCheck size={16} /> Thanh toán bảo mật tự động</div>
                        <h1 className="pg-title">Quét mã QR chuyển khoản</h1>
                        <p className="pg-subtitle">Hệ thống sẽ tự động xác nhận và chuyển trang ngay khi nhận được tiền từ bạn</p>
                        
                        <div style={{ 
                            display: 'inline-flex', 
                            alignItems: 'center', 
                            gap: '8px', 
                            marginTop: '12px', 
                            padding: '6px 14px', 
                            background: '#fef2f2', 
                            border: '1px solid #fecaca', 
                            borderRadius: '20px', 
                            color: '#dc2626',
                            fontWeight: '600',
                            fontSize: '14px'
                        }}>
                            <Clock size={16} /> Thời gian giữ đơn: {formatTime(timeLeft)}
                        </div>
                    </div>

                    <div className="pg-content-grid">
                        <div className="pg-qr-column">
                            <div className="pg-qr-box">
                                <img src={sepayQrUrl} alt="QR Code Thanh Toán SePay" className="pg-qr-img" />
                            </div>
                            <span className="pg-qr-hint"><QrCode size={14} /> Mã QR đã đính kèm chính xác số tiền và nội dung</span>
                        </div>

                        <div className="pg-info-column">
                            <div className="pg-info-box">
                                <div className="pg-info-row">
                                    <span className="pg-label">Ngân hàng</span>
                                    <span className="pg-value highlight">{bankName}</span>
                                </div>
                                <div className="pg-info-row">
                                    <span className="pg-label">Chủ tài khoản</span>
                                    <span className="pg-value uppercase">{accountName}</span>
                                </div>
                                <div className="pg-info-row">
                                    <span className="pg-label">Số tài khoản</span>
                                    <div className="pg-copy-group">
                                        <span className="pg-value bold">{accountNumber}</span>
                                        <button className="pg-copy-btn" onClick={() => handleCopyText(accountNumber)} title="Sao chép STK">
                                            <Copy size={14} />
                                        </button>
                                    </div>
                                </div>
                                <div className="pg-info-row">
                                    <span className="pg-label">Số tiền</span>
                                    <span className="pg-value price">{fmt(total)}</span>
                                </div>
                                <div className="pg-info-row highlight-bg">
                                    <span className="pg-label">Nội dung CK</span>
                                    <div className="pg-copy-group">
                                        <span className="pg-value code-text">{noiDungChuyenKhoan}</span>
                                        <button className="pg-copy-btn active" onClick={() => handleCopyText(noiDungChuyenKhoan)} title="Sao chép nội dung">
                                            {copied ? <CheckCircle2 size={14} color="#059669" /> : <Copy size={14} />}
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div className="pg-warning-note">
                                ⏳ <strong>Đang chờ thanh toán...</strong> Vui lòng giữ nguyên nội dung chuyển khoản <strong>{noiDungChuyenKhoan}</strong>.
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PaymentGateway;