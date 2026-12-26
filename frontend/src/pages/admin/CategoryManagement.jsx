import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, X, Folder, ChevronRight, Hash } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AdminAPI } from '../../services/adminService';
import toast from 'react-hot-toast';

const CategoryPublisherManagement = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [tenLoai, setTenLoai] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await AdminAPI.getCategories();
      setCategories(data?.content || data || []);
    } catch (err) {
      toast.error('Lỗi tải danh mục từ Server');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (cat = null) => {
    if (cat) {
      setEditingCat(cat);
      setTenLoai(cat?.tenLoai || '');
    } else {
      setEditingCat(null);
      setTenLoai('');
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    const loadingToast = toast.loading('Đang xử lý...');
    try {
      const payload = { tenLoai };
      if (editingCat) {
        await AdminAPI.updateCategory(editingCat.id, payload);
        toast.success('Cập nhật thành công', { id: loadingToast });
      } else {
        await AdminAPI.addCategory(payload);
        toast.success('Thêm mới thành công', { id: loadingToast });
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      toast.error('Lỗi: ' + err.message, { id: loadingToast });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Bạn có chắc muốn xóa?")) return;
    try {
      await AdminAPI.deleteCategory(id);
      toast.success("Xóa thành công");
      fetchData();
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Lỗi khi xóa danh mục";

      toast.error(message);
    }
  };

  return (
    <div className="category-management animate-in" style={{ padding: '24px', background: '#f8fafc', minHeight: '100vh' }}>
      
      {/* Header chuẩn không tràn nút */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', marginBottom: '24px', background: '#fff', padding: '16px 24px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#1e293b', whiteSpace: 'nowrap' }}>Quản lý Danh mục</h3>
        <button
          type="button"
          onClick={() => handleOpenModal()}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            padding: '0 16px',
            height: '36px',
            width: 'fit-content',
            maxWidth: 'fit-content',
            flex: '0 0 auto',
            borderRadius: '6px',
            fontWeight: 500,
            fontSize: '13px',
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
            whiteSpace: 'nowrap'
          }}
        >
          <Plus size={15} /> Thêm mới
        </button>
      </header>

      {/* Bảng phân chia tỉ lệ cột chuẩn xác */}
      <div className="admin-table-container" style={{ background: '#fff', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
        <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', tableLayout: 'fixed' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <th style={{ width: '15%', padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#475569', fontSize: '11px', textTransform: 'uppercase' }}>ID</th>
              <th style={{ width: '70%', padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#475569', fontSize: '11px', textTransform: 'uppercase' }}>Tên phân loại (Danh mục)</th>
              <th style={{ width: '15%', padding: '12px 16px', textAlign: 'center', fontWeight: 600, color: '#475569', fontSize: '11px', textTransform: 'uppercase' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [1, 2, 3].map(i => (
                <tr key={i}>
                  <td colSpan="3" style={{ padding: '24px' }}>
                    <div className="skeleton" style={{ height: '40px', borderRadius: '4px' }} />
                  </td>
                </tr>
              ))
            ) : categories?.length === 0 ? (
              <tr>
                <td colSpan="3" style={{ padding: '40px 0', textAlign: 'center', color: '#94a3b8' }}>
                  <Folder className="empty-state-icon" style={{ margin: '0 auto 12px', color: '#cbd5e1' }} size={32} />
                  <p style={{ fontWeight: 500, margin: 0 }}>Chưa có danh mục nào.</p>
                </td>
              </tr>
            ) : (
              <AnimatePresence mode="popLayout">
                {categories?.map((cat, idx) => (
                  <motion.tr 
                    key={cat?.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    style={{ borderBottom: '1px solid #f1f5f9' }}
                  >
                    <td style={{ padding: '12px 16px', textAlign: 'left', verticalAlign: 'middle', fontWeight: 500, color: '#64748b' }}>
                      #{cat?.id}
                    </td>

                    <td style={{ padding: '12px 16px', textAlign: 'left', verticalAlign: 'middle' }}>
                      <div style={{ fontWeight: 600, fontSize: '14px', color: '#1e293b' }}>
                        {cat?.tenLoai}
                      </div>
                    </td>

                    <td style={{ padding: '12px 16px', textAlign: 'center', verticalAlign: 'middle' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', alignItems: 'center' }}>
                        <button 
                          onClick={() => handleOpenModal(cat)} 
                          className="btn btn-secondary" 
                          style={{ padding: '6px', borderRadius: '4px', background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          onClick={() => handleDelete(cat?.id)} 
                          className="btn btn-danger" 
                          style={{ padding: '6px', borderRadius: '4px', background: '#fff', color: '#ef4444', border: '1px solid #fca5a5', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Thêm / Cập nhật Danh mục */}
      <AnimatePresence>
        {showModal && (
          <div className="admin-modal-overlay">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="admin-modal-content"
              style={{ maxWidth: '420px', background: '#fff', borderRadius: '12px', overflow: 'hidden' }}
            >
              <div style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1e293b' }}>
                  {editingCat ? 'Cập nhật danh mục' : 'Thêm mới danh mục'}
                </h3>
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}
                >
                  <X size={18} />
                </button>
              </div>
              
              <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
                <div className="form-group" style={{ marginBottom: '20px' }}>
                  <label className="form-label" style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: 500, color: '#334155' }}>
                    Tên danh mục
                  </label>
                  <input 
                    required 
                    className="form-control" 
                    value={tenLoai} 
                    onChange={(e) => setTenLoai(e.target.value)} 
                    placeholder="Nhập tên phân loại..." 
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
                
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                  <button 
                    type="button" 
                    onClick={() => setShowModal(false)} 
                    className="btn btn-secondary"
                    style={{ padding: '8px 16px', borderRadius: '6px', background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#475569', cursor: 'pointer' }}
                  >
                    Hủy
                  </button>
                  <button 
                    type="submit" 
                    className="btn btn-primary" 
                    disabled={submitting}
                    style={{ padding: '8px 16px', borderRadius: '6px', background: '#2563eb', color: '#fff', border: 'none', cursor: 'pointer' }}
                  >
                    {submitting ? 'Đang lưu...' : 'Lưu danh mục'}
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

export default CategoryPublisherManagement;