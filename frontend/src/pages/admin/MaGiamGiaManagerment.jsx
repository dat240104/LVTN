import React, { useEffect, useState, useMemo } from 'react';
import { AdminAPI } from '../../services/adminService';
import {
    Plus,
    Search,
    Edit,
    Trash2,
    X,
    Loader2,
    TicketPercent
} from 'lucide-react';
import toast from 'react-hot-toast';
import '../../styles/ncc.css';

const MaGiamGiaManagerment = () => {
    const [discounts, setDiscounts] = useState([]);
    const [campaigns, setCampaigns] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingDiscount, setEditingDiscount] = useState(null);
    const [formData, setFormData] = useState({
        chien_dich_id: '',
        code: '',
        phan_tram_giam: '',
        so_luong_con_lai: '',
        ngay_bat_dau: '',
        ngay_ket_thuc: ''
    });
    useEffect(() => {
        fetchData();
    }, []);
    const generateCode = () => {
    const chars =
            "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        let result = "";
        for (let i = 0; i < 8; i++) {
            result += chars.charAt(
                Math.floor(Math.random() * chars.length)
            );
        }
        setFormData(prev => ({
            ...prev,
            code: `SALE-${result}`
        }));
    };
    
    const fetchData = async () => {
        setLoading(true);
        try {
            const [discountRes, campaignRes] = await Promise.all([
                AdminAPI.getMaGiamGia(),
                AdminAPI.getChienDich()
            ]);
            const discountData =
                discountRes?.data?.data ||
                discountRes?.data ||
                [];
            const campaignData =
                campaignRes?.data?.data ||
                campaignRes?.data ||
                [];
            setDiscounts(discountData);
            setCampaigns(campaignData);
        } catch (error) {
            console.error(error);
            toast.error('Không thể tải dữ liệu');
        } finally {
            setLoading(false);
        }
    };
    const filteredDiscounts = useMemo(() => {
        return discounts.filter(item =>
            item.code
                ?.toLowerCase()
                .includes(searchTerm.toLowerCase())
        );
    }, [discounts, searchTerm]);
    const resetForm = () => {
        setEditingDiscount(null);
        setFormData({
            chien_dich_id: '',
            code: '',
            phan_tram_giam: '',
            so_luong_con_lai: '',
            ngay_bat_dau: '',
            ngay_ket_thuc: ''
        });
    };
    const handleEdit = item => {
        setEditingDiscount(item);
        setFormData({
            chien_dich_id: item.chien_dich_id || '',
            code: item.code || '',
            phan_tram_giam: item.phan_tram_giam || '',
            so_luong_con_lai: item.so_luong_con_lai || '',
            ngay_bat_dau: item.ngay_bat_dau || '',
            ngay_ket_thuc: item.ngay_ket_thuc || ''
        });
        setShowModal(true);
    };
    const handleSubmit = async e => {e.preventDefault();
        try {
            if (editingDiscount) {
                await AdminAPI.updateMaGiamGia(
                    editingDiscount.ma_id,
                    formData
                );
                toast.success('Cập nhật thành công');
            } else {
                await AdminAPI.createMaGiamGia(formData);
                toast.success('Thêm mã giảm giá thành công');
            }
            setShowModal(false);
            resetForm();
            fetchData();
        } catch (error) {
            const message =
            error?.response?.data?.message ||
            error?.message
            toast.error(message);
        }
    };
    const handleDelete = async id => {
        if (
            !window.confirm(
                'Bạn có chắc muốn xóa mã giảm giá này?'
            )
        )
            return;
        try {
            await AdminAPI.deleteMaGiamGia(id);
            toast.success('Xóa thành công');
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
        <div className="ncc-management-page">
            <header className="ncc-header">
                <h3>Quản Lý Mã Giảm Giá</h3>
                <div className="ncc-actions-container">
                    <div className="ncc-search-box">
                        <Search
                            size={16}
                            className="ncc-search-icon"
                        />
                        <input
                            type="text"
                            placeholder="Tìm mã giảm giá..."
                            value={searchTerm}
                            onChange={e =>
                                setSearchTerm(e.target.value)
                                }/>
                    </div>
                    <button
                        className="btn btn-primary"
                        onClick={() => {
                            resetForm();
                            generateCode();
                            setShowModal(true);
                        }}>
                        <Plus size={16} />
                        Thêm mã giảm giá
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
                                <th>Code</th>
                                <th>Chiến dịch</th>
                                <th>% Giảm</th>
                                <th>Số lượng</th>
                                <th>Ngày bắt đầu</th>
                                <th>Ngày kết thúc</th>
                                <th>Hành động</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredDiscounts.map(item => (
                                <tr key={item.ma_id}>
                                    <td>
                                        #{item.ma_id}
                                    </td>
                                    <td>
                                        <div
                                            style={{
                                                display:
                                                    'flex',
                                                alignItems:
                                                    'center',
                                                gap: '8px'
                                            }}>
                                            <TicketPercent
                                                size={16}
                                            />
                                            {item.code}
                                        </div>
                                    </td>
                                    <td>
                                        {item.chien_dich?.ten_chien_dich ||'-'}
                                    </td>
                                    <td>
                                        {
                                            item.phan_tram_giam
                                        } %
                                    </td>
                                    <td>
                                        {
                                            item.so_luong_con_lai
                                        }
                                    </td>
                                    <td>
                                        {item.ngay_bat_dau?.split(' ')[0]}
                                    </td>
                                    <td>
                                        {item.ngay_ket_thuc?.split(' ')[0]}
                                    </td>
                                    <td>
                                        <button
                                            className="btn-icon"
                                            onClick={() =>
                                                handleEdit(
                                                    item
                                                )
                                            }>
                                            <Edit
                                                size={16}
                                            />
                                        </button>
                                        <button
                                            className="btn-icon text-danger"
                                            onClick={() =>
                                                handleDelete(
                                                    item.ma_id
                                                )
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
                                {editingDiscount
                                    ? 'Cập nhật mã giảm giá'
                                    : 'Thêm mã giảm giá'}
                            </h3>
                            <button
                                className="btn-icon"
                                onClick={() =>
                                    setShowModal(false)
                                }
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <form
                            onSubmit={handleSubmit}
                            className="ncc-modal-body"
                        >
                            <div className="ncc-form-group">
                                <label>
                                    Chiến dịch
                                </label>
                                <select
                                    className="form-control"
                                    value={
                                        formData.chien_dich_id
                                    }
                                    onChange={e =>
                                        setFormData({
                                            ...formData,chien_dich_id:e.target.value
                                        })
                                    }>
                                    <option value="">
                                        Chọn chiến dịch
                                    </option>
                                    {campaigns.map(
                                        campaign => (
                                            <option
                                                key={
                                                    campaign.chien_dich_id
                                                }
                                                value={
                                                    campaign.chien_dich_id
                                                }>
                                                {
                                                    campaign.ten_chien_dich
                                                }
                                            </option>
                                        ))}
                                </select>
                            </div>
                            <div className="ncc-form-group">
                                <label>Code</label>
                                <div
                                    style={{
                                        display: 'flex',
                                        gap: '10px'
                                    }}>
                                    <input
                                        required
                                        className="form-control"
                                        value={formData.code}
                                        onChange={e =>setFormData({...formData,code: e.target.value
                                            })
                                        }/>
                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={generateCode}
                                    >
                                        Random
                                    </button>
                                </div>
                            </div>
                            <div className="ncc-form-group">
                                <label>
                                    % Giảm
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    max="100"
                                    className="form-control"
                                    value={
                                        formData.phan_tram_giam
                                    }
                                    onChange={e =>
                                        setFormData({...formData,phan_tram_giam:e.target.value
                                        })}/>
                            </div>
                            <div className="ncc-form-group">
                                <label>
                                    Số lượng còn lại
                                </label>
                                <input
                                    type="number"
                                    className="form-control"
                                    value={
                                        formData.so_luong_con_lai
                                    }
                                    onChange={e =>
                                        setFormData({...formData,so_luong_con_lai:e.target.value
                                        })}/>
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
                                    onChange={e =>
                                        setFormData({...formData,ngay_bat_dau:e.target.value
                                        })}/>
                            </div>
                            <div className="ncc-form-group">
                                <label>
                                    Ngày kết thúc
                                </label>
                                <input
                                    type="date"
                                    className="form-control"
                                    value={ formData.ngay_ket_thuc
                                    }
                                    onChange={e =>setFormData({...formData,ngay_ket_thuc:e.target.value
                                        })}/>
                            </div>
                            <div className="ncc-modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() =>setShowModal(false)}>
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

export default MaGiamGiaManagerment;