import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, X, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AdminAPI } from '../../services/adminService';
import toast from 'react-hot-toast';

import AdminPagination from '../../components/admin/AdminPagination';
import '../../styles/usermanager.css';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [NhanVien, setNhanVien] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  
  // Pagination State
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  
  const [formData, setFormData] = useState({
    ten_dang_nhap: '',
    mat_khau: '',
    email: '',
    dia_chi: '',
    ten_nhan_vien: '',
    so_dien_thoai: '',
    chuc_vu: '',
    loai_nguoi_dung: ''
  });

  const fetchRoles = async () => {
    try {
      const res = await AdminAPI.getRoles();
      setRoles(Array.isArray(res) ? res : (res.data || []));
    } catch (err) {
      toast.error('Không tải được danh sách quyền');
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  useEffect(() => {
    fetchData();
  }, [page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (page === 0) fetchData();
      else setPage(0);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [userRes, nvRes] = await Promise.all([
        AdminAPI.getUsers(),
        AdminAPI.getNhanViens()
      ]);

      setUsers(Array.isArray(userRes) ? userRes : []);
      setNhanVien(Array.isArray(nvRes) ? nvRes : []);
    } catch (err) {
      toast.error('Lỗi tải dữ liệu');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (user = null) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        ten_dang_nhap: user.ten_dang_nhap || '',
        email: user.email || '',
        mat_khau: '',
        ten_nhan_vien: user.ten_nhan_vien || user.hoTen || '',
        so_dien_thoai: user.so_dien_thoai || user.soDienThoai || '',
        dia_chi: user.dia_chi || user.diaChi || '',
        chuc_vu: user.chuc_vu || '',
        loai_nguoi_dung: user.role || ''
      });
    } else {
      setEditingUser(null);
      setFormData({
        ten_dang_nhap: '',
        mat_khau: '',
        email: '',
        ten_nhan_vien: '',
        so_dien_thoai: '',
        dia_chi: '',
        chuc_vu: '',
        loai_nguoi_dung: ''
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = {
      ten_dang_nhap: formData.ten_dang_nhap,
      mat_khau: formData.mat_khau,
      email: formData.email,
      ten_nhan_vien: formData.ten_nhan_vien,
      so_dien_thoai: formData.so_dien_thoai,
      chuc_vu: formData.chuc_vu,
      dia_chi: formData.dia_chi,
      loai_nguoi_dung: parseInt(formData.loai_nguoi_dung)
    };

    try {
      await AdminAPI.addUser(payload);
      toast.success("Thành công!");
      setShowModal(false);
      fetchData();
    } catch (error) {
      setSubmitting(false);
      if (error.response) {
        const { status, data } = error.response;
        if (status === 422) {
          const validationErrors = data.errors;
          let errorMessage = "Dữ liệu không hợp lệ:\n";
          for (let key in validationErrors) {
            errorMessage += `- ${validationErrors[key].join(', ')}\n`;
          }
          toast.error(errorMessage);
        } else {
          toast.error(data.message || "Đã có lỗi xảy ra từ phía máy chủ.");
        }
      } else {
        toast.error("Không thể kết nối tới máy chủ.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Xác nhận xóa người dùng này?')) return;
    try {
      await AdminAPI.deleteUser(id);
      toast.success('Đã xóa người dùng');
      fetchData();
    } catch (err) {
      toast.error('Lỗi khi xóa người dùng');
    }
  };

  return (
    <div className="user-management animate-in">
      {/* Header */}
      <header className="user-header">
        <h3>Quản lý Thành viên</h3>
        <div className="user-actions-container">
          <div className="user-search-box">
            <Search size={16} className="user-search-icon" />
            <input 
              type="text" 
              placeholder="Tìm kiếm thành viên..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button onClick={() => handleOpenModal()} className="btn-add-user">
            <Plus size={16} /> Thêm mới
          </button>
        </div>
      </header>

      {/* Table Container */}
      <div className="user-table-container">
        <table className="user-table">
          <thead>
            <tr>
              <th className="col-user-info">Họ tên & Email</th>
              <th className="col-user-phone">Số điện thoại</th>
              <th className="col-user-address">Địa chỉ</th>
              <th className="col-user-role">Quyền</th>
              <th className="col-user-actions">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [1, 2, 3, 4].map(i => (
                <tr key={i}>
                  <td colSpan="5" style={{ padding: '24px' }}>
                    <div className="skeleton" style={{ height: '40px', borderRadius: '4px' }} />
                  </td>
                </tr>
              ))
            ) : users?.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
                  <User size={32} style={{ margin: '0 auto 12px', color: '#cbd5e1' }} />
                  <p style={{ fontWeight: 500, margin: 0 }}>Danh sách thành viên trống.</p>
                </td>
              </tr>
            ) : (
              Array.isArray(users) && users.map((user) => (
                <tr key={user?.id}>
                  <td className="col-user-info">
                    <div className="user-fullname">{user?.hoTen || 'Thành viên'}</div>
                    <div className="user-email">{user?.email || '—'}</div>
                  </td>

                  <td className="col-user-phone">
                    {user?.soDienThoai || '—'}
                  </td>

                  <td className="col-user-address">
                    <div className="user-address-text">{user?.diaChi || '—'}</div>
                  </td>

                  <td className="col-user-role">
                    <span className={`role-badge ${Number(user?.role) === 1 ? 'admin' : Number(user?.role) === 2 ? 'user' : 'staff'}`}>
                      {Number(user?.role) === 1 ? 'Admin' : Number(user?.role) === 2 ? 'User' : 'Staff'}
                    </span>
                  </td>

                  <td className="col-user-actions">
                    <div className="user-actions-cell">
                      <button onClick={() => handleOpenModal(user)} className="btn-action-edit" title="Chỉnh sửa">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => handleDelete(user?.id)} className="btn-action-delete" title="Xóa">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <AdminPagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />

      {/* Modal Thêm / Sửa Người Dùng */}
      <AnimatePresence>
        {showModal && (
          <div className="user-modal-overlay">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="user-modal-content"
            >
              <div className="user-modal-header">
                <h3>{editingUser ? 'Cập nhật Thành viên' : 'Thêm mới Thành viên'}</h3>
                <button type="button" onClick={() => setShowModal(false)} className="btn-modal-close">
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="user-modal-form">
                {/* Tên đăng nhập */}
                <div className="form-group">
                  <label className="form-label">Tên đăng nhập</label>
                  <input 
                    required 
                    className="form-control"
                    value={formData.ten_dang_nhap}
                    onChange={(e) => setFormData(prev => ({ ...prev, ten_dang_nhap: e.target.value }))}
                    placeholder="Nhập tên đăng nhập..."
                  />
                </div>

                {/* Họ và tên */}
                <div className="form-group">
                  <label className="form-label">Họ và tên</label>
                  <input 
                    required 
                    className="form-control" 
                    value={formData.ten_nhan_vien}
                    onChange={(e) => setFormData(prev => ({ ...prev, ten_nhan_vien: e.target.value }))}
                    placeholder="Nhập họ và tên..."
                  />
                </div>

                {/* Email & SĐT */}
                <div className="form-group-row">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Email</label>
                    <input 
                      required 
                      type="email" 
                      className="form-control" 
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="vd: user@gmail.com"
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Số điện thoại</label>
                    <input 
                      required 
                      className="form-control" 
                      value={formData.so_dien_thoai}
                      onChange={(e) => setFormData(prev => ({ ...prev, so_dien_thoai: e.target.value }))}
                      placeholder="VD: 0912345678"
                    />
                  </div>
                </div>

                {/* Chức vụ & Loại người dùng */}
                <div className="form-group-row">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Chức vụ</label>
                    <input 
                      required 
                      className="form-control" 
                      value={formData.chuc_vu}
                      onChange={(e) => setFormData(prev => ({ ...prev, chuc_vu: e.target.value }))}
                      placeholder="VD: Nhân viên"
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Loại người dùng</label>
                    <select
                      required
                      className="form-control"
                      value={formData.loai_nguoi_dung}
                      onChange={(e) => setFormData(prev => ({ ...prev, loai_nguoi_dung: e.target.value }))}
                    >
                      <option value="">-- Chọn quyền --</option>
                      {roles.map(role => (
                        <option key={role.loai_nguoi_dung_id} value={role.loai_nguoi_dung_id}>
                          {role.ten}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Địa Chỉ */}
                <div className="form-group">
                  <label className="form-label">Địa Chỉ</label>
                  <input 
                    required 
                    className="form-control" 
                    value={formData.dia_chi}
                    onChange={(e) => setFormData(prev => ({ ...prev, dia_chi: e.target.value }))}
                    placeholder="Nhập địa chỉ..."
                  />
                </div>

                {/* Mật khẩu */}
                <div className="form-group">
                  <label className="form-label">Mật khẩu</label>
                  <input 
                    type="password" 
                    required={!editingUser} 
                    className="form-control" 
                    value={formData.mat_khau}
                    onChange={(e) => setFormData(prev => ({ ...prev, mat_khau: e.target.value }))}
                    placeholder={editingUser ? "Bỏ trống nếu giữ nguyên..." : "Nhập mật khẩu..."}
                  />
                </div>

                {/* Action Buttons */}
                <div className="form-modal-footer">
                  <button 
                    type="button" 
                    onClick={() => setShowModal(false)} 
                    className="btn-action-edit"
                    style={{ padding: '8px 16px' }}
                  >
                    Hủy
                  </button>
                  <button 
                    type="submit" 
                    className="btn-add-user"
                    disabled={submitting}
                  >
                    {submitting ? 'Đang lưu...' : 'Lưu thông tin'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UserManagement;