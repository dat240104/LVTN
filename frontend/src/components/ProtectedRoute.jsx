import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * ProtectedRoute
 * Hợp phần bảo mật phân quyền:
 * - Admin (1) & Staff (3): Cho phép truy cập giao diện Quản trị /admin
 * - Khách/User thường (2): Chỉ truy cập các trang mua sắm
 */
const ProtectedRoute = ({ children, adminOnly = false, allowDashboard = false }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f8fafc' }}>
        <div className="ds-spin" style={{ width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTopColor: '#2563eb', borderRadius: '50%' }} />
      </div>
    );
  }

  // 1. Kiểm tra chưa đăng nhập -> Đẩy về trang /login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Lấy vai trò từ user object
  const userRole = String(
    user?.role ?? user?.quyen ?? user?.loai_nguoi_dung ?? user?.thong_tin_chi_tiet?.loai_nguoi_dung ?? ''
  ).trim();

  const isAdmin = userRole === '1';
  const isStaff = userRole === '3';
  const isDashboardUser = isAdmin || isStaff;

  if (isDashboardUser && !location.pathname.startsWith('/admin')) {
    return <Navigate to="/admin" replace />;
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  if (allowDashboard && !isDashboardUser) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;