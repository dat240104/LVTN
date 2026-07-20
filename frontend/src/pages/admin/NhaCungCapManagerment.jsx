import React, { useEffect, useState, useMemo } from 'react';
import { AdminAPI } from '../../services/adminService';
import {
    Plus,
    Search,
    Edit,
    Trash2,
    X,
    Loader2,
    Building2
} from 'lucide-react';
import toast from 'react-hot-toast';
import '../../styles/ncc.css';
const NhaCungCapManagerment = () => {
    const [suppliers, setSuppliers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingSupplier, setEditingSupplier] = useState(null);
    const [formData, setFormData] = useState({
        ten_ncc: '',
        email: '',
        so_dien_thoai: '',
        dia_chi: '',
        ghi_chu: ''
    });
    useEffect(() => {
        fetchSuppliers();
    }, []);
    const fetchSuppliers = async () => {
            setLoading(true);
        try {
            const res = await AdminAPI.getNhaCungCap();
            console.log("Response NCC:", res);
            const data = res?.data?.data || res?.data || [];
            console.log("Data NCC:", data);
            setSuppliers(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Lỗi NCC:", error);
            toast.error('Không thể tải danh sách nhà cung cấp');
        } finally {
            setLoading(false);
        }
    };
    const filteredSuppliers = useMemo(() => {
        return suppliers.filter(item =>
            item.ten_ncc
                ?.toLowerCase()
                .includes(searchTerm.toLowerCase())
        );
    }, [suppliers, searchTerm]);
    const handleEdit = (supplier) => {
        setEditingSupplier(supplier);
        setFormData({
            ten_ncc: supplier.ten_ncc || '',
            email: supplier.email || '',
            so_dien_thoai: supplier.so_dien_thoai || '',
            dia_chi: supplier.dia_chi || '',
            ghi_chu: supplier.ghi_chu || ''
        });
        setShowModal(true);
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingSupplier) {
                await AdminAPI.updateNhaCungCap(
                    editingSupplier.ncc_id,
                    formData
                );
                toast.success('Cập nhật thành công');
            } else {
                await AdminAPI.createNhaCungCap(formData);
                toast.success('Thêm nhà cung cấp thành công');
            }
            setShowModal(false);
            fetchSuppliers();
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                'Có lỗi xảy ra'
            );
        }
    };
    const handleDelete = async (id) => {
        if (!window.confirm('Bạn có chắc muốn xóa nhà cung cấp này?'))
            return;
        try {
            await AdminAPI.deleteNhaCungCap(id);
            toast.success('Xóa thành công');
            fetchSuppliers();
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                'Không thể xóa nhà cung cấp'
            );
        }
    };
    return (
        <div className="ncc-management-page">
            <header className="ncc-header">
                <h3>Quản Lý Nhà Cung Cấp</h3>
                <div className="ncc-actions-container">
                    <div className="ncc-search-box">
                        <Search size={16} className="ncc-search-icon" />
                        <input
                            type="text"
                            placeholder="Tìm nhà cung cấp..."
                            value={searchTerm}
                            onChange={(e) =>
                                setSearchTerm(e.target.value)
                            }/>
                    </div>
                    <button
                        className="btn btn-primary"
                        onClick={() => {
                            setEditingSupplier(null);
                            setFormData({
                                ten_ncc: '',
                                email: '',
                                so_dien_thoai: '',
                                dia_chi: '',
                                ghi_chu: ''
                            });
                            setShowModal(true);
                        }}>
                        <Plus size={16} />
                        Thêm NCC
                    </button>
                </div>
            </header>
            <div className="ncc-table-container">
                {loading ? (
                    <div className="loading-state">
                        <Loader2
                            className="animate-spin"
                            size={32}/>
                    </div>
                ) : (
                    <table className="ncc-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Tên NCC</th>
                                <th>Email</th>
                                <th>SĐT</th>
                                <th>Địa chỉ</th>
                                <th className="text-center">
                                    Hành động
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredSuppliers.map(item => (
                                <tr key={item.ncc_id}>
                                    <td>
                                        #{item.ncc_id}
                                    </td>
                                    <td>
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '8px'
                                            }}>
                                            <Building2 size={16} />
                                            {item.ten_ncc || '-'}
                                        </div>
                                    </td>
                                    <td>
                                        {item.email || '-'}
                                    </td>
                                    <td>
                                        {item.so_dien_thoai || '-'}
                                    </td>
                                    <td>
                                        {item.dia_chi || '-'}
                                    </td>
                                    <td className="text-center">
                                        <button
                                            className="btn-icon"
                                            onClick={() =>handleEdit(item)
                                            }>
                                            <Edit size={16} />
                                        </button>
                                        <button
                                            className="btn-icon text-danger"
                                            onClick={() =>handleDelete(item.nha_cung_cap_id
                                                )}>
                                            <Trash2 size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
            {showModal && (
                <div className="ncc-modal-overlay">
                    <div
                        className="ncc-modal-content"
                        style={{ maxWidth: '650px' }}>
                        <div className="ncc-modal-header">
                            <h3>
                                {editingSupplier
                                    ? 'Cập nhật Nhà Cung Cấp'
                                    : 'Thêm Nhà Cung Cấp'}
                            </h3>
                            <button
                                className="btn-icon"
                                onClick={() =>setShowModal(false)
                                }>
                                <X size={20} />
                            </button>
                        </div>
                        <form
                            onSubmit={handleSubmit}
                            className="ncc-modal-body">
                            <div className="ncc-form-group">
                                <label>Tên nhà cung cấp</label>
                                <input
                                    required
                                    className="form-control"
                                    value={formData.ten_ncc}
                                    onChange={(e) =>setFormData({...formData,ten_ncc:e.target.value
                                        })
                                    }/>
                            </div>
                            <div className="ncc-form-group">
                                <label>Email</label>
                                <input
                                    type="email"
                                    className="form-control"
                                    value={formData.email}
                                    onChange={(e) =>setFormData({...formData,email: e.target.value
                                        })}/>
                            </div>
                            <div className="ncc-form-group">
                                <label>Số điện thoại</label>
                                <input
                                    className="form-control"
                                    value={formData.so_dien_thoai}
                                    onChange={(e) =>setFormData({...formData,so_dien_thoai:e.target.value
                                        })
                                    }/>
                            </div>
                            <div className="ncc-form-group">
                                <label>Địa chỉ</label>
                                <textarea
                                    rows="2"
                                    className="form-control"
                                    value={formData.dia_chi}
                                    onChange={(e) =>setFormData({...formData,dia_chi:e.target.value
                                        })
                                    }/>
                            </div>
                            <div className="ncc-form-group">
                                <label>Ghi chú</label>
                                <textarea
                                    rows="3"
                                    className="form-control"
                                    value={formData.ghi_chu}
                                    onChange={(e) =>setFormData({...formData,ghi_chu:e.target.value
                                        })
                                    }/>
                            </div>
                            <div className="ncc-modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() =>setShowModal(false)
                                    }>
                                        Hủy
                                </button>
                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    >
                                    Lưu dữ liệu
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NhaCungCapManagerment;