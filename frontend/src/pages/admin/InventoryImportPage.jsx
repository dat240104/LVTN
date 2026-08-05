import React, { useState, useEffect } from 'react';
import { AdminAPI } from '../../services/adminService';
import {
    Plus, Trash2, Save, Calendar, FileText,
    Search, Eye, X, Loader2, History, ClipboardList
} from 'lucide-react';
import toast from 'react-hot-toast';
import '../../styles/inventory.css';

const InventoryImportPage = () => {
    const [activeTab, setActiveTab] = useState('history');

    // History state
    const [history, setHistory] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [selectedPhieu, setSelectedPhieu] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);

    // Book list & Supplier list for searchable select
    const [books, setBooks] = useState([]);
    const [loadingBooks, setLoadingBooks] = useState(false);
    const [suppliers, setSuppliers] = useState([]);
    const [supplierSearch, setSupplierSearch] = useState('');
    const [selectedSupplierId, setSelectedSupplierId] = useState('');
    const [openSupplierDropdown, setOpenSupplierDropdown] = useState(false);

    // Form state for creating Phieu Nhap
    const [ngayNhap, setNgayNhap] = useState(new Date().toISOString().split('T')[0]);
    const [ghiChu, setGhiChu] = useState('');
    const [chiTiet, setChiTiet] = useState([
        { sach_id: '', ten_sach: '', search_query: '', so_luong: 1, don_gia_nhap: 0, open_dropdown: false }
    ]);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchHistory();
        fetchBooks();
        fetchSuppliers();
    }, []);

    const fetchHistory = async () => {
        try {
            setLoadingHistory(true);
            const res = await AdminAPI.getPhieuNhap();
            if (res && res.data) {
                setHistory(res.data.data || []);
            } else {
                setHistory(Array.isArray(res) ? res : []);
            }
        } catch (error) {
            console.error('Lỗi fetch history:', error);
            toast.error('Không thể tải lịch sử nhập kho');
        } finally {
            setLoadingHistory(false);
        }
    };

    const fetchBooks = async () => {
        try {
            setLoadingBooks(true);
            const res = await AdminAPI.getBooks({ size: 1000 });
            if (res && res.content) {
                setBooks(res.content);
            } else if (Array.isArray(res)) {
                setBooks(res);
            }
        } catch (error) {
            console.error('Lỗi tải danh mục sách:', error);
        } finally {
            setLoadingBooks(false);
        }
    };

    const fetchSuppliers = async () => {
        try {
            const res = await AdminAPI.getNhaCungCap();
            const data = res.data?.data || res.data || res;
            setSuppliers(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Lỗi tải nhà cung cấp:', error);
        }
    };

    const handleViewDetail = (phieu) => {
        setSelectedPhieu(phieu);
        setShowDetailModal(true);
    };

    const handleAddRow = () => {
        setChiTiet([...chiTiet, { sach_id: '', ten_sach: '', search_query: '', so_luong: 1, don_gia_nhap: 0, open_dropdown: false }]);
    };

    const handleRemoveRow = (index) => {
        if (chiTiet.length === 1) {
            toast.error('Phiếu nhập phải có ít nhất 1 mặt hàng');
            return;
        }
        setChiTiet(chiTiet.filter((_, i) => i !== index));
    };

    const handleSearchChange = (index, value) => {
        const newChiTiet = [...chiTiet];
        newChiTiet[index].search_query = value;
        newChiTiet[index].open_dropdown = true;
        setChiTiet(newChiTiet);
    };

    const handleSelectBook = (index, book) => {
        const newChiTiet = [...chiTiet];
        newChiTiet[index].sach_id = book.id;
        newChiTiet[index].ten_sach = book.tenSach;
        newChiTiet[index].search_query = book.tenSach;
        newChiTiet[index].don_gia_nhap = book.gia || 0;
        newChiTiet[index].open_dropdown = false;
        setChiTiet(newChiTiet);
    };

    const handleQuantityChange = (index, value) => {
        const newChiTiet = [...chiTiet];
        newChiTiet[index].so_luong = Math.max(1, parseInt(value) || 0);
        setChiTiet(newChiTiet);
    };

    const handlePriceChange = (index, value) => {
        const newChiTiet = [...chiTiet];
        newChiTiet[index].don_gia_nhap = Math.max(0, parseFloat(value) || 0);
        setChiTiet(newChiTiet);
    };

    const closeDropdownWithDelay = (index) => {
        setTimeout(() => {
            const newChiTiet = [...chiTiet];
            if (newChiTiet[index]) {
                newChiTiet[index].open_dropdown = false;
                if (!newChiTiet[index].sach_id) {
                    newChiTiet[index].search_query = '';
                } else {
                    newChiTiet[index].search_query = newChiTiet[index].ten_sach;
                }
                setChiTiet(newChiTiet);
            }
        }, 200);
    };

    const calculateGrandTotal = () => {
        return chiTiet.reduce((sum, item) => sum + (item.so_luong * item.don_gia_nhap), 0);
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!selectedSupplierId) {
                toast.error("Vui lòng chọn nhà cung cấp");
                return;
        }
        for (let i = 0; i < chiTiet.length; i++) {
            if (!chiTiet[i].sach_id) {
                toast.error(`Vui lòng chọn sách cho dòng thứ ${i + 1}`);
                return;
            }
            if (chiTiet[i].so_luong <= 0) {
                toast.error(`Số lượng ở dòng thứ ${i + 1} phải lớn hơn 0`);
                return;
            }
        }

        try {
            setSubmitting(true);
            const payload = {
                nha_cung_cap: selectedSupplierId,
                ngay_nhap: ngayNhap,
                ghi_chu: ghiChu,
                chi_tiet: chiTiet.map(item => ({
                    sach_id: item.sach_id,
                    so_luong: item.so_luong,
                    don_gia_nhap: item.don_gia_nhap
                }))
            };

            await AdminAPI.createPhieuNhap(payload);
            toast.success("Tạo phiếu nhập kho thành công!");

            setNgayNhap(new Date().toISOString().split('T')[0]);
            setSelectedSupplierId('');
            setSupplierSearch('');
            setGhiChu('');
            setChiTiet([{ sach_id: '', ten_sach: '', search_query: '', so_luong: 1, don_gia_nhap: 0, open_dropdown: false }]);

            fetchHistory();
            setActiveTab('history');
        } catch (error) {
            console.error('Lỗi submit:', error);
            const msg = error.response?.data?.message || error.message || 'Lỗi không xác định';
            toast.error("Có lỗi xảy ra: " + msg);
        } finally {
            setSubmitting(false);
        }
    };
    console.log(suppliers);
    const filteredSuppliers = suppliers.filter(item =>
        (item.ten_ncc || "")
            .toLowerCase()
            .includes((supplierSearch || "").toLowerCase())
    );

    return (
        <div className="animate-in">
            {/* Header section */}
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginRight: 'auto' }}>
                    <h3 style={{ margin: 0, fontWeight: 500, fontSize: '18px', color: 'var(--admin-text-head)' }}>Quản Lý Nhập Kho</h3>
                </div>
                <div style={{ display: 'flex', gap: '8px', background: 'var(--admin-bg-ash)', padding: '4px', borderRadius: 'var(--admin-radius)' }}>
                    <button
                        onClick={() => setActiveTab('history')}
                        className="btn"
                        style={{
                            minHeight: '34px',
                            padding: '6px 16px',
                            background: activeTab === 'history' ? 'var(--admin-bg-pure)' : 'transparent',
                            color: activeTab === 'history' ? 'var(--admin-text-head)' : 'var(--admin-text-muted)',
                            borderRadius: 'var(--admin-radius)',
                            fontSize: '13px',
                            fontWeight: 500
                        }}
                    >
                        <History size={15} style={{ marginRight: '6px' }} /> Lịch sử nhập
                    </button>
                    <button
                        onClick={() => setActiveTab('create')}
                        className="btn"
                        style={{
                            minHeight: '34px',
                            padding: '6px 16px',
                            background: activeTab === 'create' ? 'var(--admin-bg-pure)' : 'transparent',
                            color: activeTab === 'create' ? 'var(--admin-text-head)' : 'var(--admin-text-muted)',
                            borderRadius: 'var(--admin-radius)',
                            fontSize: '13px',
                            fontWeight: 500
                        }}
                    >
                        <Plus size={15} style={{ marginRight: '6px' }} /> Tạo phiếu nhập
                    </button>
                </div>
            </header>

            {/* Content view */}
            {activeTab === 'history' ? (
                <div>
                    <div className="admin-table-container">
                        {loadingHistory ? (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px 0', gap: '12px' }}>
                                <Loader2 size={32} className="ds-spin" color="var(--admin-primary)" />
                                <span style={{ color: 'var(--admin-text-muted)', fontSize: '13px' }}>Đang tải lịch sử nhập kho...</span>
                            </div>
                        ) : history.length === 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px 0', gap: '8px' }}>
                                <FileText size={44} color="var(--admin-text-light)" style={{ opacity: 0.6 }} />
                                <span style={{ color: 'var(--admin-text-head)', fontSize: '14px', fontWeight: 500 }}>Chưa có phiếu nhập kho nào</span>
                                <button
                                    onClick={() => setActiveTab('create')}
                                    className="btn btn-primary"
                                    style={{ marginTop: '12px' }}
                                >
                                    Tạo phiếu đầu tiên
                                </button>
                            </div>
                        ) : (
                            <table className="admin-table">
                                <thead>
                                    <tr>
                                        <th style={{ width: '100px' }}>Mã Phiếu</th>
                                        <th style={{ width: '160px' }}>Ngày Nhập</th>
                                        <th style={{ width: '140px' }}>Số Mặt Hàng</th>
                                        <th style={{ width: '180px' }}>Tổng Giá Trị</th>
                                        <th>Ghi Chú</th>
                                        <th className="text-center" style={{ width: '120px' }}>Chi Tiết</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {history.map((phieu) => {
                                        const totalItems = phieu.chi_tiet?.length || 0;
                                        return (
                                            <tr key={phieu.phieu_nhap_id}>
                                                <td style={{ fontWeight: 600, color: 'var(--admin-primary)' }}>
                                                    #{phieu.phieu_nhap_id}
                                                </td>
                                                <td>
                                                    {new Date(phieu.ngay_nhap).toLocaleDateString('vi-VN')}
                                                </td>
                                                <td>{totalItems} sản phẩm</td>
                                                <td style={{ fontWeight: 600, color: '#10b981' }}>
                                                    {formatCurrency(phieu.tong_tien)}
                                                </td>
                                                <td style={{ color: 'var(--admin-text-muted)', fontSize: '13px', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                    {phieu.ghi_chu || <em style={{ color: 'var(--admin-text-light)' }}>Không có ghi chú</em>}
                                                </td>
                                                <td className="text-center">
                                                    <button
                                                        onClick={() => handleViewDetail(phieu)}
                                                        className="btn btn-secondary"
                                                        title="Xem chi tiết"
                                                        style={{ minHeight: '32px', width: '32px', height: '32px', padding: 0, borderRadius: '50%' }}
                                                    >
                                                        <Eye size={14} />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            ) : (
                /* CREATE FORM VIEW */
                <form onSubmit={handleSubmit} style={{ animation: 'fadeIn 0.3s ease-out' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px', marginBottom: '24px' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Calendar size={14} color="var(--admin-text-muted)" /> Ngày Nhập Kho
                            </label>
                            <input
                                type="date"
                                className="form-control"
                                value={ngayNhap}
                                onChange={(e) => setNgayNhap(e.target.value)}
                                required
                            />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <FileText size={14} color="var(--admin-text-muted)" /> Ghi Chú / Nhà Cung Cấp
                            </label>
                            <div className="inventory-combobox">

                            <input
                                type="text"
                                className="form-control"
                                placeholder="Tìm nhà cung cấp..."
                                value={supplierSearch}
                                onChange={(e) => {
                                    setSupplierSearch(e.target.value);
                                    setOpenSupplierDropdown(true);
                                }}
                                onFocus={() => setOpenSupplierDropdown(true)}
                                onBlur={() => {
                                    setTimeout(() => {
                                        setOpenSupplierDropdown(false);
                                    }, 200);
                                }}
                            />

                            {
                                openSupplierDropdown && (
                                    <div className="inventory-combobox-dropdown">

                                        {
                                            filteredSuppliers.length === 0 ? (

                                                <div className="inventory-combobox-item">
                                                    Không tìm thấy nhà cung cấp
                                                </div>

                                            ) : (

                                                filteredSuppliers.map(item => (

                                                    <div
                                                        key={item.id}
                                                        className="inventory-combobox-item"
                                                        onMouseDown={() => {

                                                            setSelectedSupplierId(item.ncc_id);
                                                            setSupplierSearch(item.ten_ncc);

                                                            setOpenSupplierDropdown(false);

                                                        }}
                                                    >

                                                        <div>
                                                            <div style={{ fontWeight: 600 }}>
                                                                {item.ten_ncc}
                                                            </div>

                                                            <div style={{
                                                                fontSize: "12px",
                                                                color: "#666"
                                                            }}>
                                                                {item.so_dien_thoai}
                                                            </div>
                                                        </div>

                                                    </div>

                                                ))

                                            )
                                        }

                                    </div>
                                )
                            }

                        </div>
                        </div>
                    </div>

                    <div style={{ borderTop: '1px solid var(--admin-divider)', paddingTop: '20px', marginBottom: '16px' }}>
                        <h4 style={{ margin: '0 0 16px 0', fontSize: '13px', fontWeight: 600, color: 'var(--admin-text-head)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            Danh Sách Sách Nhập Kho
                        </h4>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {chiTiet.map((row, index) => {
                                const filteredBooks = books.filter(b =>
                                    (b?.tenSach || '').toLowerCase().includes((row.search_query || '').toLowerCase()) ||
                                    (b?.tacGia?.ten || '').toLowerCase().includes((row.search_query || '').toLowerCase())
                                ).slice(0, 5);
                                return (
                                    <div
                                        key={index}
                                        style={{
                                            display: 'grid',
                                            gridTemplateColumns: '3fr 1fr 1.5fr 1.5fr auto',
                                            gap: '12px',
                                            alignItems: 'start',
                                            padding: '12px',
                                            background: 'var(--admin-bg-ash)',
                                            borderRadius: 'var(--admin-radius)'
                                        }}
                                    >
                                        <div className="inventory-combobox" style={{ margin: 0 }}>
                                            <label className="form-label" style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--admin-text-muted)', marginBottom: '4px' }}>
                                                Tên Sách / Tác Giả
                                            </label>
                                            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    style={{ background: '#fff', paddingRight: '30px' }}
                                                    placeholder="Gõ tên sách để tìm..."
                                                    value={row.search_query}
                                                    onChange={(e) => handleSearchChange(index, e.target.value)}
                                                    onFocus={() => {
                                                        const newChiTiet = [...chiTiet];
                                                        newChiTiet[index].open_dropdown = true;
                                                        setChiTiet(newChiTiet);
                                                    }}
                                                    onBlur={() => closeDropdownWithDelay(index)}
                                                />
                                                <Search size={14} style={{ position: 'absolute', right: '10px', color: 'var(--admin-text-light)' }} />
                                            </div>

                                            {row.open_dropdown && (
                                                <div className="inventory-combobox-dropdown" style={{ borderRadius: 'var(--admin-radius)' }}>
                                                    {loadingBooks ? (
                                                        <div style={{ padding: '12px', textAlign: 'center', color: 'var(--admin-text-muted)', fontSize: '13px' }}>Đang tải...</div>
                                                    ) : filteredBooks.length === 0 ? (
                                                        <div style={{ padding: '12px', textAlign: 'center', color: 'var(--admin-text-muted)', fontSize: '13px' }}>Không tìm thấy sách nào</div>
                                                    ) : (
                                                        filteredBooks.map(book => (
                                                            <div
                                                                key={book.id}
                                                                onMouseDown={() => handleSelectBook(index, book)}
                                                                className="inventory-combobox-item"
                                                            >
                                                                {book.anhBia ? (
                                                                    <img src={book.anhBia} alt={book.tenSach} className="inventory-book-thumb" />
                                                                ) : (
                                                                    <div className="inventory-book-thumb" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }} />
                                                                )}
                                                                <div className="inventory-book-info">
                                                                    <div className="inventory-book-title">{book.tenSach}</div>
                                                                    <div className="inventory-book-author">TG: {book?.tacGia?.ten || "Chưa có tác giả"}</div>
                                                                    <div className="inventory-book-stock">Tồn: {book.soLuong} cuốn</div>
                                                                </div>
                                                            </div>
                                                        ))
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        <div className="form-group" style={{ margin: 0 }}>
                                            <label className="form-label" style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--admin-text-muted)', marginBottom: '4px' }}>
                                                Số Lượng
                                            </label>
                                            <input
                                                type="number"
                                                className="form-control"
                                                style={{ background: '#fff' }}
                                                min="1"
                                                value={row.so_luong}
                                                onChange={(e) => handleQuantityChange(index, e.target.value)}
                                            />
                                        </div>

                                        <div className="form-group" style={{ margin: 0 }}>
                                            <label className="form-label" style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--admin-text-muted)', marginBottom: '4px' }}>
                                                Giá Nhập (đ)
                                            </label>
                                            <input
                                                type="number"
                                                className="form-control"
                                                style={{ background: '#fff' }}
                                                min="0"
                                                value={row.don_gia_nhap}
                                                onChange={(e) => handlePriceChange(index, e.target.value)}
                                            />
                                        </div>

                                        <div className="form-group" style={{ margin: 0 }}>
                                            <label className="form-label" style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--admin-text-muted)', marginBottom: '4px' }}>
                                                Thành Tiền
                                            </label>
                                            <div style={{ display: 'flex', alignItems: 'center', height: '40px', fontWeight: 600, color: 'var(--admin-text-head)' }}>
                                                {formatCurrency(row.so_luong * row.don_gia_nhap)}
                                            </div>
                                        </div>

                                        <div style={{ height: '100%', display: 'flex', alignItems: 'center' }}>
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveRow(index)}
                                                className="btn btn-danger"
                                                title="Xóa dòng này"
                                                style={{ marginTop: '16px', minHeight: '40px', height: '40px', width: '40px', padding: 0 }}
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '24px', borderTop: '1px dashed var(--admin-divider)', paddingTop: '20px' }}>
                            <button
                                type="button"
                                onClick={handleAddRow}
                                className="btn btn-secondary"
                            >
                                <Plus size={15} /> Thêm sách
                            </button>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
                                <div style={{ textAlign: 'right' }}>
                                    <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--admin-text-light)', textTransform: 'uppercase' }}>TỔNG TIỀN PHIẾU:</span>
                                    <h3 style={{ margin: '4px 0 0 0', color: 'var(--admin-primary)', fontSize: '20px', fontWeight: 700 }}>
                                        {formatCurrency(calculateGrandTotal())}
                                    </h3>
                                </div>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="btn btn-primary"
                                    style={{ minHeight: '42px', padding: '0 28px' }}
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 size={16} className="ds-spin" style={{ marginRight: '6px' }} /> Đang lưu...
                                        </>
                                    ) : (
                                        <>
                                            <Save size={16} style={{ marginRight: '6px' }} /> Lưu Phiếu Nhập
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
            )}

            {/* DETAIL MODAL */}
            {showDetailModal && selectedPhieu && (
                <div className="admin-modal-overlay" onClick={() => setShowDetailModal(false)}>
                    <div className="admin-modal-content animate-in" style={{ maxWidth: '750px' }} onClick={(e) => e.stopPropagation()}>
                        {/* Modal Header */}
                        <div className="inventory-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--admin-divider)', paddingBottom: '12px' }}>
                            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--admin-text-head)' }}>
                                Chi Tiết Phiếu Nhập Kho #{selectedPhieu.phieu_nhap_id}
                            </h3>
                            <button
                                onClick={() => setShowDetailModal(false)}
                                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--admin-text-light)' }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="inventory-modal-body" style={{ padding: '24px', maxHeight: '70vh', overflowY: 'auto' }}>
                            <div className="inventory-modal-info-box" style={{ background: 'var(--admin-bg-ash)', border: '1px solid var(--admin-divider)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', padding: '16px', borderRadius: 'var(--admin-radius)', marginBottom: '24px' }}>
                                <div className="inventory-modal-info-item">
                                    <span className="inventory-modal-info-label" style={{ display: 'block', fontSize: '11px', color: 'var(--admin-text-muted)' }}>Ngày Nhập Kho</span>
                                    <span className="inventory-modal-info-value" style={{ color: 'var(--admin-text-head)', fontWeight: 500 }}>
                                        {new Date(selectedPhieu.ngay_nhap).toLocaleDateString('vi-VN')}
                                    </span>
                                </div>
                                <div className="inventory-modal-info-item">
                                    <span className="inventory-modal-info-label" style={{ display: 'block', fontSize: '11px', color: 'var(--admin-text-muted)' }}>Tổng Tiền Lô Hàng</span>
                                    <span className="inventory-modal-info-value" style={{ color: '#10b981', fontWeight: 600 }}>
                                        {formatCurrency(selectedPhieu.tong_tien)}
                                    </span>
                                </div>
                                <div className="inventory-modal-info-item" style={{ gridColumn: 'span 2' }}>
                                    <span className="inventory-modal-info-label" style={{ display: 'block', fontSize: '11px', color: 'var(--admin-text-muted)' }}>Ghi Chú / Nguồn hàng</span>
                                    <span className="inventory-modal-info-value" style={{ fontWeight: 'normal', color: 'var(--admin-text-body)' }}>
                                        {selectedPhieu.ghi_chu || <em>Không có ghi chú nào</em>}
                                    </span>
                                </div>
                            </div>

                            <h4 style={{ margin: '0 0 12px 0', fontSize: '11px', color: 'var(--admin-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>
                                Danh sách sách thực tế ({selectedPhieu.chi_tiet?.length || 0})
                            </h4>

                            <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr>
                                        <th style={{ textAlign: 'left', padding: '8px' }}>Tên Sách</th>
                                        <th style={{ textAlign: 'center', padding: '8px' }}>Số Lượng</th>
                                        <th style={{ textAlign: 'right', padding: '8px' }}>Đơn Giá Nhập</th>
                                        <th style={{ textAlign: 'right', padding: '8px' }}>Thành Tiền</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {selectedPhieu.chi_tiet?.map((item, idx) => (
                                        <tr key={idx} style={{ borderBottom: '1px solid var(--admin-divider)' }}>
                                            <td style={{ padding: '10px 8px', fontWeight: 500, color: 'var(--admin-text-head)' }}>
                                                {item.sach?.tenSach || item.ten_sach || `Sách ID: ${item.sach_id}`}
                                            </td>
                                            <td style={{ textAlign: 'center', padding: '10px 8px' }}>
                                                {item.so_luong}
                                            </td>
                                            <td style={{ textAlign: 'right', padding: '10px 8px' }}>
                                                {formatCurrency(item.don_gia_nhap)}
                                            </td>
                                            <td style={{ textAlign: 'right', padding: '10px 8px', fontWeight: 600, color: '#10b981' }}>
                                                {formatCurrency(item.so_luong * item.don_gia_nhap)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
export default InventoryImportPage;