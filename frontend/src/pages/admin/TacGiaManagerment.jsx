import React, { useEffect, useState, useMemo } from 'react';
import { AdminAPI } from '../../services/adminService';
import { Plus, Search, Edit, Trash2, X, Loader2, User } from 'lucide-react';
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
            setAuthors(Array.isArray(data) ? data : []);
        } catch (error) {
            toast.error('Không thể tải danh sách tác giả');
        } finally {
            setLoading(false);
        }
    };

    const filteredAuthors = useMemo(() => {
        return authors.filter(author =>
            author.ten_tac_gia?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [searchTerm, authors]);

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
                            placeholder="Tìm tác giả..."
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
                                <th>ID</th>
                                <th>Tên Tác Giả</th>
                                <th>Bút Danh</th>
                                <th>Năm Sinh</th>
                                <th>Quê Quán</th>
                                <th>Tiểu Sử</th>
                                <th className="text-center">Hành động</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredAuthors.map(author => (
                                <tr key={author.tac_gia_id}>
                                    <td>#{author.tac_gia_id}</td>
                                    <td>{author.ten_tac_gia}</td>
                                    <td>{author.but_danh || '-'}</td>
                                    <td>{author.nam_sinh ? author.nam_sinh.substring(0, 4) : '-'}</td>
                                    <td>{author.que_quan || '-'}</td>
                                    <td style={{ fontSize: '0.85rem', lineHeight: '1.5' }}>{author.tieu_su}</td>
                                    <td className="text-center">
                                        <button className="btn-icon" onClick={() => handleEdit(author)}><Edit size={16}/></button>
                                        <button className="btn-icon text-danger" onClick={() => handleDelete(author.tac_gia_id)}><Trash2 size={16}/></button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* MODAL CHI TIẾT */}
            {showModal && (
                <div className="tg-modal-overlay">
                    <div className="tg-modal-content" style={{ maxWidth: '600px' }}>
                        <div className="tg-modal-header">
                            <h3>{editingAuthor ? 'Cập nhật tác giả' : 'Thêm tác giả'}</h3>
                            <button className="btn-icon" onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="tg-modal-body">
                            <div className="tg-form-group">
                                <label>Tên tác giả</label>
                                <input required className="form-control" value={formData.ten_tac_gia} onChange={(e) => setFormData({...formData, ten_tac_gia: e.target.value})} />
                            </div>
                            <div className="tg-form-group">
                                <label>Bút danh</label>
                                <input className="form-control" value={formData.but_danh || ''} onChange={(e) => setFormData({...formData, but_danh: e.target.value})} />
                            </div>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <div className="tg-form-group" style={{ flex: 1 }}>
                                    <label>Năm sinh</label>
                                    <input type="date" className="form-control" value={formData.nam_sinh || ''} onChange={(e) => setFormData({...formData, nam_sinh: e.target.value})} />
                                </div>
                                <div className="tg-form-group" style={{ flex: 1 }}>
                                    <label>Năm mất</label>
                                    <input type="date" className="form-control" value={formData.nam_mat || ''} onChange={(e) => setFormData({...formData, nam_mat: e.target.value})} />
                                </div>
                            </div>
                            <div className="tg-form-group">
                                <label>Quê quán</label>
                                <input className="form-control" value={formData.que_quan || ''} onChange={(e) => setFormData({...formData, que_quan: e.target.value})} />
                            </div>
                            <div className="tg-form-group">
                                <label>Tiểu sử</label>
                                <textarea rows="3" className="form-control" value={formData.tieu_su || ''} onChange={(e) => setFormData({...formData, tieu_su: e.target.value})} />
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