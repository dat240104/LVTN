import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import AdminLayout from '../../layouts/AdminLayout/AdminLayout';

// Component Bán hàng POS cho Nhân viên
import StaffSales from '../staff/StaffSales';

// Components Quản trị cho Admin
import Dashboard from './Dashboard';
import BookManagement from './BookManagement';
import CategoryManagement from './CategoryManagement';
import UserManagement from './UserManagement';
import OrderManagement from './OrderManagement';
import InventoryImportPage from './InventoryImportPage';
import InventoryExportPage from './InventoryExportPage';
import TacGiaManagerment from './TacGiaManagerment';
import NhaCungCapManagerment from './NhaCungCapManagerment';
import ChienDichManagerment from './ChienDichmanagerment';
import Tonkhomanagerment from './Tonkhomanagerment';
import MaGiamGiaManagerment from './MaGiamGiaManagerment';

const AdminApp = () => {
  const { user } = useAuth();

  // Lấy vai trò người dùng (1: Admin, 3: Staff)
  const userRole = String(
    user?.role ?? user?.quyen ?? user?.loai_nguoi_dung ?? user?.thong_tin_chi_tiet?.loai_nguoi_dung ?? ''
  ).trim();

  const isStaff = userRole === '3';

  return (
    <Routes>
      <Route element={<AdminLayout />}>
        {isStaff ? (
          /* ================= ROUTE DÀNH CHO NHÂN VIÊN (STAFF) ================= */
          <>
            <Route index element={<StaffSales />} />
            <Route path="pos" element={<StaffSales />} />
            <Route path="sales" element={<StaffSales />} />
            {/* Nếu Staff cố tình truy cập các đường dẫn admin khác -> Đẩy về /admin */}
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </>
        ) : (
          /* ================= ROUTE DÀNH CHO QUẢN TRỊ (ADMIN) ================= */
          <>
            <Route index element={<Dashboard />} />
            <Route path="books" element={<BookManagement />} />
            <Route path="categories" element={<CategoryManagement />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="orders" element={<OrderManagement />} />
            <Route path="phieu-xuat" element={<InventoryExportPage />} />
            <Route path="phieu-nhap" element={<InventoryImportPage />} />
            <Route path="tac-gia" element={<TacGiaManagerment />} />
            <Route path="nha-cung-cap" element={<NhaCungCapManagerment />} />
            <Route path="chien-dich" element={<ChienDichManagerment />} />
            <Route path="ton-kho" element={<Tonkhomanagerment />} />
            <Route path="ma-giam-gia" element={<MaGiamGiaManagerment />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </>
        )}
      </Route>
    </Routes>
  );
};

export default AdminApp;