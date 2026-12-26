import React, { useState, useEffect, useRef } from 'react';
import {
  Plus, Search, Edit2, Trash2, X, Image as ImageIcon,
  BookOpen, Upload
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AdminAPI } from '../../services/adminService';
import toast from 'react-hot-toast';
import '../../styles/book.css';
import AdminPagination from '../../components/admin/AdminPagination';

const BookManagement = () => {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const fileInputRef = useRef(null);
  const isFirstMount = useRef(true);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedAuthors, setSelectedAuthors] = useState([]);
  const [searchSachTerm, setSearchSachTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [formData, setFormData] = useState({
    ten_sach: '',
    ten_tac_gia: '',
    nha_xuat_ban: '',
    gia: '',
    so_luong_ton: 0,
    loai_sach: '',
    mo_ta: '',
    trang_thai: 1,
    trong_luong: '',
    chieu_dai: '',
    chieu_rong: '',
    chieu_cao: '',
    so_trang: '',
    anh_bia: '',
    chien_dich: ''
  });

  // Debounce từ khóa tìm kiếm và reset về trang 1 khi đổi từ khóa
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchSachTerm);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchSachTerm]);

  // Reset về trang 1 khi đổi danh mục lọc
  useEffect(() => {
    if (isFirstMount.current) return;
    setPage(1);
  }, [selectedCategory]);

  // Gọi API lấy dữ liệu theo đúng page, từ khóa và danh mục hiện tại
  useEffect(() => {
    isFirstMount.current = false;
    fetchData();
  }, [page, debouncedSearch, selectedCategory]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [booksRes, catsRes, campaignRes] = await Promise.all([
        AdminAPI.getBooks({
          search: debouncedSearch,
          loai_sach: selectedCategory || undefined,
          page: selectedCategory ? 1 : page,
          size: selectedCategory ? 9999 : 8
        }),
        AdminAPI.getCategories(),
        AdminAPI.getChienDich()
      ]);

      if (booksRes && Array.isArray(booksRes.content)) {
        setBooks(booksRes.content);
        setTotalPages(booksRes.totalPages || 1);
      } else {
        setBooks([]);
        setTotalPages(1);
      }

      const catData = catsRes?.data?.data || catsRes?.data || catsRes || [];
      setCategories(Array.isArray(catData) ? catData : []);
      const camData = campaignRes?.data?.data || campaignRes?.data || [];
      setCampaigns(Array.isArray(camData) ? camData : []);
    } catch (err) {
      console.error('Lỗi fetch:', err);
      toast.error('Lỗi kết nối dữ liệu từ Server');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchTacGia = async (val) => {
    if (val.length > 0) {
      try {
        const res = await AdminAPI.searchTacGia(val);
        const data = res.data || [];
        setSuggestions(data);
        setShowSuggestions(true);
      } catch (err) {
        console.error('Lỗi tìm kiếm:', err);
      }
    } else {
      setShowSuggestions(false);
    }
  };

  const handleOpenModal = (book = null) => {
    setSelectedFile(null);
    setPreviewUrl('');
    if (book) {
      setEditingBook(book);
      if (book.tacGia) {
        setSelectedAuthors([
          {
            tac_gia_id: book.tacGia.id,
            ten_tac_gia: book.tacGia.ten
          }
        ]);
      } else {
        setSelectedAuthors([]);
      }
      setFormData({
        ten_sach: book.tenSach || '',
        ten_tac_gia: '',
        nha_xuat_ban: book.nhaXuatBan || '',
        gia: book.gia || '',
        so_luong_ton: book.soLuong ?? book.so_luong_ton ?? 0,
        loai_sach:
          book.loaiSach?.id?.loai_sach_id ? String(book.loaiSach.id.loai_sach_id) :
          book.loaiSach?.id?.id ? String(book.loaiSach.id.id) :
          typeof book.loaiSach?.id === 'number' || typeof book.loaiSach?.id === 'string' ? String(book.loaiSach.id) :
          book.loai_sach_id ? String(book.loai_sach_id) :
          book.loai_sach?.id ? String(book.loai_sach.id) :
          book.loai_sach ? String(book.loai_sach) : '',
        mo_ta: book.moTa || '',
        trang_thai: book.trangThai ?? 1,
        trong_luong: book.trongLuong || '',
        so_trang: book.soTrang || '',
        chieu_dai: book.chieuDai || '',
        chieu_rong: book.chieuRong || '',
        chieu_cao: book.chieuCao || '',
        anh_bia: book.anhBia || '',
        chien_dich: book.chienDich?.id?.chien_dich_id
          ? String(book.chienDich.id.chien_dich_id)
          : (book.chienDich?.chien_dich_id || book.chienDich?.id ? String(book.chienDich.chien_dich_id || book.chienDich.id) : '')
      });
      if (book.anhBia) {
        setPreviewUrl(book.anhBia);
      }
    } else {
      setEditingBook(null);
      setSelectedAuthors([]);
      setFormData({
        ten_sach: '',
        ten_tac_gia: '',
        nha_xuat_ban: '',
        gia: '',
        so_luong_ton: 0,
        loai_sach: '',
        mo_ta: '',
        trang_thai: 1,
        trong_luong: '',
        so_trang: '',
        chieu_dai: '',
        chieu_rong: '',
        chieu_cao: '',
        anh_bia: '',
        chien_dich: ''
      });
    }
    setShowModal(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error('Vui lòng chỉ chọn tệp tin hình ảnh!');
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const categoryId = parseInt(formData.loai_sach, 10);
    if (!formData.loai_sach || isNaN(categoryId)) {
      toast.error('Vui lòng chọn danh mục hợp lệ');
      return;
    }

    if (selectedAuthors.length === 0) {
      toast.error('Vui lòng chọn ít nhất một tác giả');
      return;
    }

    setSubmitting(true);
    const loadingToast = toast.loading('Đang cập nhật sản phẩm...');
    try {
      const formPayload = new FormData();
      formPayload.append('ten_sach', formData.ten_sach);
      selectedAuthors.forEach((author) => {
        formPayload.append('tac_gia_ids[]', author.tac_gia_id);
      });
      formPayload.append('nha_xuat_ban', formData.nha_xuat_ban || '');
      formPayload.append('gia', parseFloat(formData.gia) || 0);
      if (!editingBook) {
        formPayload.append('so_luong_ton', 0);
      }
      formPayload.append('loai_sach', categoryId);
      formPayload.append('mo_ta', formData.mo_ta || '');
      formPayload.append('trang_thai', parseInt(formData.trang_thai, 10));
      formPayload.append('trong_luong', parseInt(formData.trong_luong, 10) || 0);
      formPayload.append('so_trang', parseInt(formData.so_trang, 10) || 0);
      formPayload.append('chieu_dai', parseFloat(formData.chieu_dai) || 0);
      formPayload.append('chieu_rong', parseFloat(formData.chieu_rong) || 0);
      formPayload.append('chieu_cao', parseFloat(formData.chieu_cao) || 0);
      formPayload.append('chien_dich', formData.chien_dich || '');

      if (selectedFile) {
        formPayload.append('anh_bia_file', selectedFile);
      } else if (editingBook && formData.anh_bia) {
        formPayload.append('anh_bia', formData.anh_bia);
      }

      if (editingBook) {
        await AdminAPI.updateBook(editingBook.id, formPayload);
        toast.success('Cập nhật sản phẩm thành công!', { id: loadingToast });
      } else {
        await AdminAPI.addBook(formPayload);
        toast.success('Thêm sản phẩm mới thành công!', { id: loadingToast });
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      toast.error(`Lỗi: ${err.response?.data?.message || err.message}`, { id: loadingToast });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa sản phẩm này?')) return;
    try {
      await AdminAPI.deleteBook(id);
      toast.success('Đã xóa sản phẩm');
      fetchData();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message);
    }
  };

  const getBookCategoryId = (book) => {
    const ls = book?.loaiSach || book?.loai_sach || book?.theLoai;
    if (!ls) return '';

    if (typeof ls === 'string' || typeof ls === 'number') {
      return String(ls);
    }

    const idField = ls.id;
    if (typeof idField === 'object' && idField !== null) {
      const nestedId = idField.loai_sach_id ?? idField.id ?? idField.ma_loai;
      if (nestedId !== undefined && nestedId !== null) {
        return String(nestedId);
      }
    } else if (idField !== undefined && idField !== null) {
      return String(idField);
    }

    const directId = ls.loai_sach_id ?? ls.ma_loai ?? book?.loai_sach_id ?? book?.loaiSachId;
    return directId !== undefined && directId !== null ? String(directId) : '';
  };

  const selectedCategoryObj = categories.find(
    (c) => String(c.id ?? c.loai_sach_id) === String(selectedCategory)
  );
  const selectedCategoryName = (
    selectedCategoryObj?.tenLoai ||
    selectedCategoryObj?.ten_loai ||
    ''
  )
    .trim()
    .toLowerCase();

  const filteredBooks = selectedCategory
    ? books.filter((book) => {
        const bookCatId = getBookCategoryId(book);
        if (bookCatId && bookCatId === String(selectedCategory)) {
          return true;
        }
        const bookCatName = (
          book?.loaiSach?.tenLoai ||
          book?.loaiSach?.ten_loai ||
          book?.theLoai?.tenLoai ||
          ''
        )
          .trim()
          .toLowerCase();
        return Boolean(selectedCategoryName) && bookCatName === selectedCategoryName;
      })
    : books;

  return (
    <div className="book-management animate-in" style={{ padding: '24px', background: '#f8fafc', minHeight: '100vh' }}>
      <header className="book-management-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', background: '#fff', padding: '16px 24px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', flexWrap: 'wrap', gap: '12px' }}>
        <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#1e293b' }}>Quản lý Sản phẩm</h3>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <select
            className="form-control"
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              fontSize: '13px',
              minWidth: '180px',
              background: '#fff',
              cursor: 'pointer'
            }}
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="">Tất cả loại sách</option>
            {categories?.map((cat, idx) => {
              const catId = cat.id ?? cat.loai_sach_id;
              return (
                <option key={catId ?? idx} value={String(catId)}>
                  {cat.tenLoai || cat.ten_loai}
                </option>
              );
            })}
          </select>

          <div style={{ position: 'relative', width: '260px' }}>
            <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={16} />
            <input
              type="text"
              placeholder="Tìm kiếm sách, tác giả..."
              className="form-control"
              style={{ width: '100%', padding: '8px 12px 8px 36px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
              value={searchSachTerm}
              onChange={(e) => setSearchSachTerm(e.target.value)}
            />
          </div>

          <button
            type="button"
            onClick={() => handleOpenModal()}
            className="btn btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 16px', borderRadius: '6px', fontWeight: 500, fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            <Plus size={16} /> Thêm mới
          </button>
        </div>
      </header>

      <div className="admin-table-container" style={{ background: '#fff', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
        <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', tableLayout: 'fixed' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <th style={{ width: '38%', padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#475569', fontSize: '11px', textTransform: 'uppercase' }}>Thông tin Sản phẩm</th>
              <th style={{ width: '16%', padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#475569', fontSize: '11px', textTransform: 'uppercase' }}>Danh mục</th>
              <th style={{ width: '14%', padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#475569', fontSize: '11px', textTransform: 'uppercase' }}>Giá niêm yết</th>
              <th style={{ width: '8%', padding: '12px 16px', textAlign: 'center', fontWeight: 600, color: '#475569', fontSize: '11px', textTransform: 'uppercase' }}>Kho</th>
              <th style={{ width: '12%', padding: '12px 16px', textAlign: 'center', fontWeight: 600, color: '#475569', fontSize: '11px', textTransform: 'uppercase' }}>Trạng thái</th>
              <th style={{ width: '12%', padding: '12px 16px', textAlign: 'center', fontWeight: 600, color: '#475569', fontSize: '11px', textTransform: 'uppercase' }}>Hành động</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [1, 2, 3, 4].map((i) => (
                <tr key={`book-skeleton-${i}`}>
                  <td colSpan="6" style={{ padding: '24px' }}>
                    <div className="skeleton" style={{ height: '40px', borderRadius: '4px' }} />
                  </td>
                </tr>
              ))
            ) : !books || !Array.isArray(books) || books.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ padding: '40px 0', textAlign: 'center', color: '#94a3b8' }}>
                  Chưa có dữ liệu sản phẩm nào trong Database.
                </td>
              </tr>
            ) : (
              filteredBooks.map((book, idx) => {
                const rowKey = book?.id ? `book-row-${book.id}` : `book-idx-${idx}`;
                return (
                  <tr key={rowKey} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', textAlign: 'left', verticalAlign: 'middle' }}>
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', overflow: 'hidden' }}>
                        <div style={{ width: '40px', height: '54px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden', flexShrink: 0, border: '1px solid #e2e8f0' }}>
                          {book?.anhBia ? (
                            <img src={book.anhBia} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ccc', fontSize: '10px' }}>No Img</div>
                          )}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', overflow: 'hidden' }}>
                          <div style={{ fontWeight: 600, fontSize: '13px', color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {book?.tenSach || 'Chưa có tên'}
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {book?.tacGia?.ten || 'Không rõ tác giả'}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td style={{ padding: '12px 16px', textAlign: 'left', verticalAlign: 'middle' }}>
                      <span style={{ display: 'inline-block', padding: '4px 10px', background: '#f1f5f9', color: '#475569', borderRadius: '4px', fontSize: '12px', fontWeight: 500, whiteSpace: 'nowrap' }}>
                        {book?.loaiSach?.tenLoai || book?.theLoai?.tenLoai || 'Chưa phân loại'}
                      </span>
                    </td>

                    <td style={{ padding: '12px 16px', textAlign: 'left', verticalAlign: 'middle' }}>
                      <div style={{ fontWeight: 600, color: '#1e293b' }}>
                        {book?.gia ? `${Number(book.gia).toLocaleString()}đ` : '0đ'}
                      </div>
                    </td>

                    <td style={{ padding: '12px 16px', textAlign: 'center', verticalAlign: 'middle' }}>
                      <span style={{ fontWeight: 500 }}>{book?.soLuong ?? book?.so_luong ?? 0}</span>
                    </td>

                    <td style={{ padding: '12px 16px', textAlign: 'center', verticalAlign: 'middle' }}>
                      {(() => {
                        const stock = Number(book?.soLuong ?? 0) === 0;
                        return (
                          <span style={{
                            display: 'inline-block', padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: 600, whiteSpace: 'nowrap',
                            background: stock ? '#fee2e2' : '#dcfce7',
                            color: stock ? '#b91c1c' : '#15803d'
                          }}>
                            {stock ? 'Hết hàng' : 'Còn hàng'}
                          </span>
                        );
                      })()}
                    </td>

                    <td style={{ padding: '12px 16px', textAlign: 'center', verticalAlign: 'middle' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', alignItems: 'center' }}>
                        <button onClick={() => handleOpenModal(book)} className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '12px', background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer' }}>Sửa</button>
                        <button onClick={() => handleDelete(book?.id)} className="btn btn-danger" style={{ padding: '4px 10px', fontSize: '12px', background: '#fff', color: '#ef4444', border: '1px solid #fca5a5', borderRadius: '4px', cursor: 'pointer' }}>Xóa</button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {!selectedCategory && (
        <AdminPagination
          currentPage={page - 1}
          totalPages={totalPages}
          onPageChange={(newPageIndex) => setPage(newPageIndex + 1)}
        />
      )}

      <AnimatePresence>
        {showModal && (
          <div className="admin-modal-overlay">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="admin-modal-content"
              style={{ maxWidth: '800px' }}
            >
              <div style={{ padding: '20px 32px', borderBottom: '1px solid var(--admin-divider)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontWeight: 500, fontSize: '18px' }}>{editingBook ? 'Cập nhật Sản phẩm' : 'Thêm Sản phẩm mới'}</h3>
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary" style={{ minWidth: '32px', minHeight: '32px', padding: 0, borderRadius: '50%' }}><X size={18} /></button>
              </div>

              <form onSubmit={handleSubmit} style={{ padding: '32px', maxHeight: '80vh', overflowY: 'auto' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
                  <div className="form-group" style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', padding: '16px', border: '1px dashed var(--admin-divider)', borderRadius: '4px', background: 'var(--admin-bg-ash)' }}>
                    <label className="form-label" style={{ fontWeight: 500, width: '100%', textAlign: 'left' }}>Hình ảnh bìa sách</label>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/*"
                      style={{ display: 'none' }}
                    />

                    <div
                      onClick={() => fileInputRef.current.click()}
                      style={{ width: '120px', height: '160px', border: '1px solid var(--admin-divider)', borderRadius: '4px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', overflow: 'hidden', background: '#fff', position: 'relative' }}
                    >
                      {previewUrl ? (
                        <img src={previewUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <div style={{ textAlign: 'center', color: 'var(--admin-text-light)', padding: '10px' }}>
                          <Upload size={24} style={{ margin: '0 auto 8px' }} />
                          <span style={{ fontSize: '12px' }}>Chọn ảnh</span>
                        </div>
                      )}
                    </div>
                    {previewUrl && (
                      <button type="button" onClick={() => { setSelectedFile(null); setPreviewUrl(''); }} style={{ fontSize: '12px', color: '#c53030', background: 'none', border: 'none', cursor: 'pointer' }}>Xóa ảnh lựa chọn</button>
                    )}
                  </div>

                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Tên sách</label>
                    <input required className="form-control" value={formData.ten_sach} onChange={(e) => setFormData({ ...formData, ten_sach: e.target.value })} />
                  </div>

                  <div className="form-group" style={{ position: 'relative' }}>
                    <label className="form-label">Tác giả</label>
                    <input
                      className="form-control"
                      placeholder="Nhập tên tác giả..."
                      value={formData.ten_tac_gia}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormData({ ...formData, ten_tac_gia: val });
                        handleSearchTacGia(val);
                      }}
                    />
                    {showSuggestions && suggestions.length > 0 && (
                      <ul
                        style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          background: '#fff',
                          border: '1px solid #ddd',
                          maxHeight: '200px',
                          overflowY: 'auto',
                          zIndex: 999,
                          listStyle: 'none',
                          padding: 0,
                          margin: 0
                        }}>
                        {suggestions.map((author) => (
                          <li
                            key={author.tac_gia_id}
                            style={{
                              padding: '10px',
                              cursor: 'pointer'
                            }}
                            onClick={() => {
                              const exists = selectedAuthors.some(a => a.tac_gia_id === author.tac_gia_id);
                              if (!exists) {
                                setSelectedAuthors(prev => [...prev, author]);
                              }
                              setFormData(prev => ({ ...prev, ten_tac_gia: '' }));
                              setSuggestions([]);
                              setShowSuggestions(false);
                            }}>
                            {author.ten_tac_gia}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Nhà xuất bản</label>
                    <input className="form-control" value={formData.nha_xuat_ban} onChange={(e) => setFormData({ ...formData, nha_xuat_ban: e.target.value })} placeholder="VD: NXB Trẻ" />
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', gridColumn: 'span 2' }}>
                    {selectedAuthors.map(author => (
                      <div
                        key={author.tac_gia_id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '4px 10px',
                          background: '#f3f4f6',
                          borderRadius: '20px'
                        }}
                      >
                        <span>{author.ten_tac_gia}</span>
                        <button
                          type="button"
                          style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                          onClick={() => setSelectedAuthors(selectedAuthors.filter(item => item.tac_gia_id !== author.tac_gia_id))}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Danh mục Thể loại</label>
                    <select
                      className="form-control"
                      value={formData.loai_sach}
                      onChange={(e) => setFormData({ ...formData, loai_sach: e.target.value })}
                    >
                      <option value="">-- Chọn danh mục thể loại --</option>
                      {categories?.map(cat => (
                        <option key={cat.id} value={cat.id}>
                          {cat.tenLoai || cat.ten_loai}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Giá (VNĐ)</label>
                    <input required type="number" className="form-control" value={formData.gia} onChange={(e) => setFormData({ ...formData, gia: e.target.value })} />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Số lượng kho</label>
                    <input
                      type="number"
                      className="form-control"
                      value={editingBook ? (formData.so_luong_ton ?? 0) : 0}
                      disabled
                      readOnly
                      style={{ backgroundColor: '#f1f5f9', color: '#64748b', cursor: 'not-allowed' }}
                    />
                    <small style={{ display: 'block', marginTop: '4px', fontSize: '11px', color: '#64748b' }}>
                      {editingBook
                        ? 'Tồn kho được cập nhật tự động qua Phiếu Nhập / Xuất.'
                        : 'Mặc định là 0 khi tạo mới. Tạo Phiếu Nhập Kho để tăng số lượng.'}
                    </small>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Số trang</label>
                    <input type="number" min="0" className="form-control" value={formData.so_trang} onChange={(e) => setFormData({ ...formData, so_trang: e.target.value })} placeholder="VD: 320" />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Trọng lượng (gram)</label>
                    <input type="number" min="0" className="form-control" value={formData.trong_luong} onChange={(e) => setFormData({ ...formData, trong_luong: e.target.value })} placeholder="VD: 450" />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Chiều dài (cm)</label>
                    <input className="form-control" value={formData.chieu_dai} onChange={(e) => setFormData({ ...formData, chieu_dai: e.target.value })} />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Chiều rộng (cm)</label>
                    <input className="form-control" value={formData.chieu_rong} onChange={(e) => setFormData({ ...formData, chieu_rong: e.target.value })} />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Chiều cao (cm)</label>
                    <input className="form-control" value={formData.chieu_cao} onChange={(e) => setFormData({ ...formData, chieu_cao: e.target.value })} />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Trạng thái</label>
                    <select className="form-control" value={formData.trang_thai} onChange={(e) => setFormData({ ...formData, trang_thai: parseInt(e.target.value, 10) })}>
                      <option value={1}>Đang bán</option>
                      <option value={0}>Ngưng bán</option>
                    </select>
                  </div>

                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Mô tả sản phẩm</label>
                    <textarea className="form-control" rows={3} value={formData.mo_ta} onChange={(e) => setFormData({ ...formData, mo_ta: e.target.value })} style={{ resize: 'none' }} />
                  </div>

                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Chiến dịch khuyến mãi</label>
                    <select
                      className="form-control"
                      value={formData.chien_dich || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        chien_dich: e.target.value === '' ? '' : e.target.value
                      })}
                    >
                      <option value="">-- Không áp dụng chiến dịch --</option>
                      {campaigns.map((item) => (
                        <option key={item.chien_dich_id} value={String(item.chien_dich_id)}>
                          {item.ten_chien_dich}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px', justifyContent: 'flex-end', marginTop: '16px', paddingTop: '24px', borderTop: '1px solid var(--admin-divider)' }}>
                  <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">Hủy bỏ</button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Đang xử lý...' : 'Lưu dữ liệu'}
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

export default BookManagement;