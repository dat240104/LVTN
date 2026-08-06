import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { orderAPI } from '../../services/userService';
import { useCart } from '../../contexts/CartContext';
import { ShieldCheck, Copy, CheckCircle2, ArrowLeft, Loader2, QrCode, Clock } from 'lucide-react';
import './Payment.css';

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n || 0) + 'đ';

const PaymentGateway = () => {
    const { state } = useLocation();
    const navigate = useNavigate();
    const { fetchCart } = useCart();
    const [copied, setCopied] = useState(false);
    const [createdOrder, setCreatedOrder] = useState(null);
    const [loadingInit, setLoadingInit] = useState(true);       
    const [timeLeft, setTimeLeft] = useState(300);
    const [isExpired, setIsExpired] = useState(false);
    
    const hasInitialized = useRef(false);
    const isCancelling = useRef(false);
    const parseServerDate = (dateStr) => {
    if (!dateStr) return Date.now();
    if (typeof dateStr === 'number') return dateStr;

    // Tách các thành phần YYYY, MM, DD, HH, mm, ss
    const parts = String(dateStr).split(/[- T:]/);
        if (parts.length >= 6) {
            const year = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1;
            const day = parseInt(parts[2], 10);
            const hour = parseInt(parts[3], 10);
            const minute = parseInt(parts[4], 10);
            const second = parseInt(parts[5], 10);
            return new Date(year, month, day, hour, minute, second).getTime();
        }
        return Date.now();
    };
    useEffect(() => {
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
    const handleExpireOrder = async () => {
        if (isCancelling.current) return;
        isCancelling.current = true;
        setIsExpired(true);
        try {
            const orderId = createdOrder?.don_hang_id || state?.createdOrder?.don_hang_id || createdOrder?.temp_session_id;
            if (orderId) {
                await orderAPI.cancelExpiredOrder(orderId);
            }
            toast.error("Đã hết thời gian thanh toán (5 phút). Đơn hàng đã tự động bị hủy!");
        } catch (error) {
            console.error("Lỗi khi tự động hủy đơn hàng quá hạn:", error);
        } finally {
            setTimeout(() => {
                navigate('/orders', { replace: true });
            }, 2000);
        }
    };
    useEffect(() => {
        if (loadingInit || !createdOrder) return;
        const createdAt = parseServerDate(createdOrder.ngay_tao);
        const EXPIRE_DURATION_SEC = 300;// 5 phút
        const expireAt = createdAt + EXPIRE_DURATION_SEC * 1000;
        const calculateTimeLeft = () => {
            const now = Date.now();
            return Math.floor((expireAt - now) / 1000);
        };
        let diff = calculateTimeLeft();
        if (diff <= 0 && state?.createdOrder) {
            diff = EXPIRE_DURATION_SEC;
        }
        if (diff <= 0) {
            setTimeLeft(0);
            handleExpireOrder();
            return;
        }
        setTimeLeft(diff);
        const timer = setInterval(() => {
            const remaining = calculateTimeLeft();
            if (remaining <= 0) {
                clearInterval(timer);
                setTimeLeft(0);
                handleExpireOrder();
            } else {
                setTimeLeft(remaining);
            }
        }, 1000);
        return () => clearInterval(timer);
    }, [createdOrder, loadingInit]);

    const formatTime = (seconds) => {
        const totalSec = Math.max(0, seconds);
        const m = Math.floor(totalSec / 60);
        const s = totalSec % 60;
        return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    };

    // Luồng kiểm tra trạng thái thanh toán tự động ngầm
    useEffect(() => {
        const sessionId = createdOrder?.temp_session_id || createdOrder?.don_hang_id;
        if (!sessionId || isExpired) return;

        const intervalId = setInterval(async () => {
            try {
                const res = await orderAPI.checkPaymentStatus(sessionId);
                if (res && (res.is_paid || res.success)) {
                    clearInterval(intervalId);
                    toast.success("Thanh toán thành công!");
                    navigate('/confirm', { state: { orderId: res.don_hang_id || sessionId }, replace: true });
                }
            } catch (error) {
                console.error("Lỗi kiểm tra trạng thái thanh toán ngầm:", error);
            }
        }, 4000);

        return () => clearInterval(intervalId);
    }, [createdOrder, navigate, isExpired]);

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
                <button className="pg-back-link" onClick={() => navigate('/orders')}>
                    <ArrowLeft size={16} /> Quay lại trang đơn hàng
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
                            color: isExpired ? '#991b1b' : '#dc2626',
                            fontWeight: '600',
                            fontSize: '14px'
                        }}>
                            <Clock size={16} /> Thời gian giữ đơn: {isExpired ? 'Đã hết hạn' : formatTime(timeLeft)}
                        </div>
                    </div>
                    <div className="pg-content-grid">
                        <div className="pg-qr-column">
                            <div className="pg-qr-box">
                                <img src={sepayQrUrl} alt="QR Code Thanh Toán" className="pg-qr-img" />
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