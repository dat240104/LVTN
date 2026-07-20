import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from '../../layouts/AdminLayout/AdminLayout';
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
  return (
    <Routes>
      <Route element={<AdminLayout />}>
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
        <Route path="ton-kho" element={<Tonkhomanagerment />}/>
        <Route path="ma-giam-gia" element={< MaGiamGiaManagerment/>}/>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
};

export default AdminApp;
