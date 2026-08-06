import React, { useEffect, useState, useMemo } from 'react';
import { AdminAPI } from '../../services/adminService';
import { Plus, Search, Edit, Trash2, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import '../../styles/tacgia.css';

const TacGiaManagerment = () => {
    const [authors, setAuthors] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingAuthor, setEditingAuthor] = useState(null);
    const [formData, setFormData] = useState({
        ten_tac_gia: '',
        but_danh: '',
        nam_sinh: '',
        nam_mat: '',
        que_quan: '',
        tieu_su: ''
    });

    useEffect(() => {
        fetchAuthors();
    }, []);

    const fetchAuthors = async () => {
        setLoading(true);
        try {
            const res = await AdminAPI.getTacGia();
            const data = res?.data?.data || res?.data || [];
            
            // 🎯 Sắp xếp danh sách tác giả theo ID tăng dần
            const sortedData = (Array.isArray(data) ? data : []).sort((a, b) => Number(a.tac_gia_id) - Number(b.tac_gia_id));
            
            setAuthors(sortedData);
        } catch (error) {
            toast.error('Không thể tải danh sách tác giả');
        } finally {
            setLoading(false);
        }
    };

    // Lọc theo từ khóa tìm kiếm & duy trì thứ tự sắp xếp theo ID
    const filteredAuthors = useMemo(() => {
        return authors.filter(author =>
            author.ten_tac_gia?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            author.but_danh?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [searchTerm, authors]);

    // 🎯 Bổ sung hàm handleEdit bị thiếu
    const handleEdit = (author) => {
        setEditingAuthor(author);
        setFormData({
            ten_tac_gia: author.ten_tac_gia || '',
            but_danh: author.but_danh || '',
            nam_sinh: author.nam_sinh ? author.nam_sinh.substring(0, 10) : '',
            nam_mat: author.nam_mat ? author.nam_mat.substring(0, 10) : '',
            que_quan: author.que_quan || '',
            tieu_su: author.tieu_su || ''
        });
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingAuthor) {
                await AdminAPI.updateTacGia(editingAuthor.tac_gia_id, formData);
                toast.success('Cập nhật tác giả thành công');
            } else {
                await AdminAPI.createTacGia(formData);
                toast.success('Thêm tác giả thành công');
            }
            setShowModal(false);
            fetchAuthors();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Có lỗi xảy ra');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Bạn có chắc muốn xóa tác giả này?')) return;
        try {
            await AdminAPI.deleteTacGia(id);
            toast.success('Xóa thành công');
            fetchAuthors();
        } catch (error) {
            const message =
                error?.response?.data?.message ||
                error?.message ||
                'Không thể xóa tác giả';

            toast.error(message);
        }
    };

    return (
        <div className="tg-management-page">
            <header className="tg-header">
                <h3>Quản Lý Tác Giả</h3>
                <div className="tg-actions-container">
                    <div className="tg-search-box">
                        <Search size={16} className="tg-search-icon" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm theo tên, bút danh..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button className="btn btn-primary" onClick={() => {
                        setEditingAuthor(null);
                        setFormData({
                            ten_tac_gia: '',
                            but_danh: '',
                            nam_sinh: '',
                            nam_mat: '',
                            que_quan: '',
                            tieu_su: ''
                        });
                        setShowModal(true);
                    }}>
                        <Plus size={16} /> Thêm tác giả
                    </button>
                </div>
            </header>

            <div className="tg-table-container">
                {loading ? (
                    <div className="loading-state"><Loader2 className="animate-spin" size={32} /></div>
                ) : (
                    <table className="tg-table">
                        <thead>
                            <tr>
                                <th style={{ width: '80px' }}>ID</th>
                                <th style={{ width: '180px' }}>Tên Tác Giả</th>
                                <th style={{ width: '140px' }}>Bút Danh</th>
                                <th style={{ width: '100px' }}>Năm Sinh</th>
                                <th style={{ width: '160px' }}>Quê Quán</th>
                                <th style={{ width: 'auto' }}>Tiểu Sử</th>
                                <th style={{ width: '120px', textAlign: 'center' }}>Hành động</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredAuthors.length === 0 ? (
                                <tr>
                                    <td colSpan="7" style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                                        Không tìm thấy tác giả nào.
                                    </td>
                                </tr>
                            ) : (
                                filteredAuthors.map(author => (
                                    <tr key={author.tac_gia_id}>
                                        <td className="tg-id-col">#{author.tac_gia_id}</td>
                                        <td className="tg-name-col">{author.ten_tac_gia}</td>
                                        <td>{author.but_danh || '—'}</td>
                                        <td>{author.nam_sinh ? author.nam_sinh.substring(0, 4) : '—'}</td>
                                        <td>{author.que_quan || '—'}</td>
                                        <td className="tg-bio-col">{author.tieu_su || '—'}</td>
                                        <td className="text-center">
                                            <div className="tg-actions-cell">
                                                <button className="btn-icon" title="Chỉnh sửa" onClick={() => handleEdit(author)}>
                                                    <Edit size={16} />
                                                </button>
                                                <button className="btn-icon text-danger" title="Xóa tác giả" onClick={() => handleDelete(author.tac_gia_id)}>
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            {/* MODAL THÊM / CẬP NHẬT TÁC GIẢ */}
            {showModal && (
                <div className="tg-modal-overlay">
                    <div className="tg-modal-content">
                        <div className="tg-modal-header">
                            <h3>{editingAuthor ? 'Cập nhật tác giả' : 'Thêm tác giả'}</h3>
                            <button className="btn-close" onClick={() => setShowModal(false)}><X size={18} /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="tg-modal-body">
                            <div className="tg-form-group">
                                <label>Tên tác giả <span style={{ color: 'red' }}>*</span></label>
                                <input required className="form-control" value={formData.ten_tac_gia} onChange={(e) => setFormData({ ...formData, ten_tac_gia: e.target.value })} placeholder="VD: Nguyễn Nhật Ánh" />
                            </div>
                            <div className="tg-form-group">
                                <label>Bút danh</label>
                                <input className="form-control" value={formData.but_danh || ''} onChange={(e) => setFormData({ ...formData, but_danh: e.target.value })} placeholder="VD: Ánh Nam" />
                            </div>
                            <div style={{ display: 'flex', gap: '16px' }}>
                                <div className="tg-form-group" style={{ flex: 1 }}>
                                    <label>Năm sinh</label>
                                    <input type="date" className="form-control" value={formData.nam_sinh || ''} onChange={(e) => setFormData({ ...formData, nam_sinh: e.target.value })} />
                                </div>
                                <div className="tg-form-group" style={{ flex: 1 }}>
                                    <label>Năm mất</label>
                                    <input type="date" className="form-control" value={formData.nam_mat || ''} onChange={(e) => setFormData({ ...formData, nam_mat: e.target.value })} />
                                </div>
                            </div>
                            <div className="tg-form-group">
                                <label>Quê quán</label>
                                <input className="form-control" value={formData.que_quan || ''} onChange={(e) => setFormData({ ...formData, que_quan: e.target.value })} placeholder="VD: Quảng Nam" />
                            </div>
                            <div className="tg-form-group">
                                <label>Tiểu sử</label>
                                <textarea rows="4" className="form-control" style={{ resize: 'none' }} value={formData.tieu_su || ''} onChange={(e) => setFormData({ ...formData, tieu_su: e.target.value })} placeholder="Nhập tóm tắt tiểu sử tác giả..." />
                            </div>
                            <div className="tg-modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
                                <button type="submit" className="btn btn-primary">Lưu dữ liệu</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TacGiaManagerment;