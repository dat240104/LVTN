import React, { useEffect, useState, useMemo } from 'react';
import { AdminAPI } from '../../services/adminService';
import {
    Plus,
    Search,
    Edit,
    Trash2,
    X,
    Loader2,
    Megaphone
} from 'lucide-react';
import toast from 'react-hot-toast';
import '../../styles/ncc.css';

const ChienDichManagerment = () => {
    const [campaigns, setCampaigns] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingCampaign, setEditingCampaign] = useState(null);
    const [formData, setFormData] = useState({
        ten_chien_dich: '',
        mo_ta: '',
        ngay_bat_dau: '',
        ngay_ket_thuc: ''
    });
    useEffect(() => {
        fetchCampaigns();
    }, []);
    const fetchCampaigns = async () => {
        setLoading(true);

        try {
            const res = await AdminAPI.getChienDich();

            console.log(res);

            const data = Array.isArray(res.data)
                ? res.data
                : Array.isArray(res.data.data)
                ? res.data.data
                : [];

            setCampaigns(data);

        } catch (error) {
            console.error(error);
            toast.error('Không thể tải danh sách chiến dịch');
        } finally {
            setLoading(false);
        }
    };
    const filteredCampaigns = useMemo(() => {
        return campaigns.filter(item =>
            item.ten_chien_dich
                ?.toLowerCase()
                .includes(searchTerm.toLowerCase())
        );
    }, [campaigns, searchTerm]);
    const handleEdit = campaign => {
        setEditingCampaign(campaign);
        setFormData({
            ten_chien_dich: campaign.ten_chien_dich || '',
            mo_ta: campaign.mo_ta || '',
            ngay_bat_dau: campaign.ngay_bat_dau || '',
            ngay_ket_thuc: campaign.ngay_ket_thuc || ''
        });
        setShowModal(true);
    };
    const resetForm = () => {
        setEditingCampaign(null);
        setFormData({
            ten_chien_dich: '',
            mo_ta: '',
            ngay_bat_dau: '',
            ngay_ket_thuc: ''
        });
    };
    const handleSubmit = async e => {
        e.preventDefault();
        try {
            if (editingCampaign) {
                await AdminAPI.updateChienDich(
                    editingCampaign.chien_dich_id,
                    formData
                );
                toast.success('Cập nhật thành công');
            } else {
                await AdminAPI.createChienDich(formData);
                toast.success('Thêm chiến dịch thành công');
            }
            setShowModal(false);
            resetForm();
            fetchCampaigns();
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                    'Có lỗi xảy ra'
            );
        }
    };
    const handleDelete = async id => {
        if (!window.confirm('Bạn có chắc muốn xóa chiến dịch này?'))
            return;
        try {
            await AdminAPI.deleteChienDich(id);
            toast.success('Xóa thành công');
            fetchCampaigns();
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                    'Không thể xóa chiến dịch'
            );
        }
    };
    return (
        <div className="ncc-management-page">
            <header className="ncc-header">
                <h3>Quản Lý Chiến Dịch</h3>
                <div className="ncc-actions-container">
                    <div className="ncc-search-box">
                        <Search
                            size={16}
                            className="ncc-search-icon"
                        />
                        <input
                            type="text"
                            placeholder="Tìm chiến dịch..."
                            value={searchTerm}
                            onChange={e =>
                                setSearchTerm(e.target.value)
                            }
                        />
                    </div>
                    <button
                        className="btn btn-primary"
                        onClick={() => {resetForm();setShowModal(true);
                        }}
                    >
                        <Plus size={16} />
                        Thêm chiến dịch
                    </button>
                </div>
            </header>

            <div className="ncc-table-container">
                {loading ? (
                    <div className="loading-state">
                        <Loader2
                            className="animate-spin"
                            size={32}
                        />
                    </div>
                ) : (
                    <table className="ncc-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Tên chiến dịch</th>
                                <th>Ngày bắt đầu</th>
                                <th>Ngày kết thúc</th>
                                <th>Hành động</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredCampaigns.map(item => (
                                <tr key={item.chien_dich_id}>
                                    <td>
                                        #{item.chien_dich_id}
                                    </td>
                                    <td>
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems:
                                                    'center',
                                                gap: '8px'
                                            }}
                                        >
                                            <Megaphone
                                                size={16}
                                            />
                                            {
                                                item.ten_chien_dich
                                            }
                                        </div>
                                    </td>
                                    <td>
                                        {
                                            item.ngay_bat_dau?.split(' ')[0]
                                        }
                                    </td>
                                    <td>
                                        {
                                            item.ngay_ket_thuc?.split(' ')[0]
                                        }
                                    </td>
                                    <td>
                                        <button
                                            className="btn-icon"
                                            onClick={() =>handleEdit(item)}>
                                            <Edit size={16}/>
                                        </button>
                                        <button
                                            className="btn-icon text-danger"
                                            onClick={() =>handleDelete(item.chien_dich_id)
                                            }>
                                            <Trash2
                                                size={16}
                                            />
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
                        style={{
                            maxWidth: '650px'
                        }}>
                        <div className="ncc-modal-header">
                            <h3>
                                {editingCampaign
                                    ? 'Cập nhật chiến dịch'
                                    : 'Thêm chiến dịch'}
                            </h3>
                            <button
                                className="btn-icon"
                                onClick={() =>
                                    setShowModal(false)
                                }>
                                <X size={20} />
                            </button>
                        </div>
                        <form
                            onSubmit={handleSubmit}
                            className="ncc-modal-body"
                        >
                            <div className="ncc-form-group">
                                <label>
                                    Tên chiến dịch
                                </label>
                                <input
                                    required
                                    className="form-control"
                                    value={
                                        formData.ten_chien_dich
                                    }
                                    onChange={e =>setFormData({...formData,ten_chien_dich:e.target.value
                                        })
                                    }/>
                            </div>
                            <div className="ncc-form-group">
                                <label>Mô tả</label>
                                <textarea
                                    rows="4"
                                    className="form-control"
                                    value={
                                        formData.mo_ta
                                    }
                                    onChange={e =>setFormData({...formData,mo_ta:e.target.value
                                        })
                                    }/>
                            </div>
                            <div className="ncc-form-group">
                                <label>
                                    Ngày bắt đầu
                                </label>
                                <input
                                    type="date"
                                    className="form-control"
                                    value={
                                        formData.ngay_bat_dau
                                    }
                                    onChange={e =>setFormData({...formData,ngay_bat_dau:e.target.value
                                        })
                                    }/>
                            </div>
                            <div className="ncc-form-group">
                                <label>
                                    Ngày kết thúc
                                </label>
                                <input
                                    type="date"
                                    className="form-control"
                                    value={formData.ngay_ket_thuc
                                    }
                                    onChange={e =>setFormData({...formData,ngay_ket_thuc:e.target.value
                                        })
                                    }
                                />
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
                                    className="btn btn-primary">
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

export default ChienDichManagerment;