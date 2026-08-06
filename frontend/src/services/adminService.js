import { adminAxios as axios } from '../axiosClient';

// const mapBook = (book = {}) => ({
//   id: book.sach_id,
//   tenSach: book.ten_sach,
//   tacGia: {
//       // Truy cập phần tử đầu tiên của mảng tac_gia
//       id: (Array.isArray(book.tac_gia) && book.tac_gia.length > 0)
//           ? book.tac_gia[0].tac_gia_id
//           : '',
//       ten: (Array.isArray(book.tac_gia) && book.tac_gia.length > 0)
//           ? book.tac_gia[0].ten_tac_gia
//           : 'Chưa có tác giả'
//     },
//   nhaXuatBan: book.nha_xuat_ban,
//   gia: book.gia,
//   soLuong: book.so_luong_ton,
//   loaiSach: {
//     id: book.loai_sach || '',
//     tenLoai: book.loai_sach?.ten_loai|| ''
//   },
//   moTa: book.mo_ta,
//   trangThai: book.trang_thai,
//   anhBia: book.anh_bia,
//   trongLuong: book.trong_luong,
//   chieuDai: book.chieu_dai,
//   chieuRong: book.chieu_rong,
//   chieuCao: book.chieu_cao,
//   soTrang: book.so_trang,
//   chienDich: {
//       id: book.chien_dich || ''
//     }
// });
const mapBook = (book = {}) => ({
  id: book.sach_id,
  tenSach: book.ten_sach,
  tacGia: {
    id: (Array.isArray(book.tac_gia) && book.tac_gia.length > 0)
        ? book.tac_gia[0].tac_gia_id
        : '',
    ten: (Array.isArray(book.tac_gia) && book.tac_gia.length > 0)
        ? book.tac_gia[0].ten_tac_gia
        : 'Chưa có tác giả'
  },
  nhaXuatBan: book.nha_xuat_ban,
  gia: book.gia,
  giaBan: book.gia_ban,
  phanTramSale: book.phan_tram_sale,
  soLuong: book.so_luong_ton,
  loaiSach: {
    id: book.loai_sach || '',
    tenLoai: book.loai_sach?.ten_loai || ''
  },
  moTa: book.mo_ta,
  trangThai: book.trang_thai,
  anhBia: book.anh_bia,
  trongLuong: book.trong_luong,
  chieuDai: book.chieu_dai,
  chieuRong: book.chieu_rong,
  chieuCao: book.chieu_cao,
  soTrang: book.so_trang,
  chienDich: book.chien_dich || book.chienDich || null
});
const mapCategory = (cat = {}) => ({
  id: cat.loai_sach_id,
  tenLoai: cat.ten_loai,
});

const mapUser = (user = {}) => ({
  id: user.khach_hang_id||user.nhan_vien_id,
  tenDangNhap: user.tai_khoan?.ten_dang_nhap || '',
  email: user.email,
  soDienThoai: user.so_dien_thoai,
  diaChi: user.dia_chi,
  role: user.tai_khoan?.loai_nguoi_dung || '',
  hoTen: user.ten_khach_hang || user.ten_nhan_vien || '',
  chucVu: user.chuc_vu || '',
  namSinh: user.nam_sinh || '',
  gioiTinh: user.gioi_tinh || ''
});

const normalizeApiResponse = (res) => {
  if (!res) return null;
  if (res.success && res.data !== undefined) return res.data;
  return res;
};

const buildBookPayload = (payload = {}) => ({
  ten_sach: payload.tenSach,
  tac_gia: payload.tacGia,
  nha_xuat_ban: payload.nhaXuatBan,
  gia: Number(payload.gia) || 0,
  so_luong_ton: Number(payload.soLuong) || 0,
  loai_sach:payload.loai_sach?.id || '',
  mo_ta: payload.moTa,
  trang_thai: Number(payload.trangThai) || 0,
  anh_bia: payload.anhBia,
  trong_luong: Number(payload.trongLuong) || 0,
  chieu_dai: Number(payload.chieuDai) || 0,
  chieu_rong: Number(payload.chieuRong) || 0,
  chieu_cao: Number(payload.chieuCao) || 0,
  so_trang: Number(payload.soTrang) || 0,
});
export const AdminAPI = {
  getBooks: async (params) => {
    const res = await axios.get('/sach', {
      params: {
        search: params?.search || undefined,
        page: params?.page > 0 ? params.page : 1,
        size: params?.size || undefined,
      }
    });
    const data = normalizeApiResponse(res);
    // console.log("RAW API DATA:", data?.data?.[0]);
    return {
      content: Array.isArray(data?.data) ? data.data.map(mapBook) : [],
      totalPages: data?.last_page || 1
    };
  },
  getRevenueStats: async (type) => {
      const res = await axios.get(`/admin/revenue-stats`, {
        params: { type: type }
      });
      const data = normalizeApiResponse(res);
      return Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
    },

  addBook: (data) => {
    if (data instanceof FormData) {
      return axios.post('/sach', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
    }
    return axios.post('/sach', buildBookPayload(data));
  },
  updateBook: (id, data) => {
    if (data instanceof FormData) {
      return axios.post(`/sach/${id}`, data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
    }
    return axios.post(`/sach/${id}`, buildBookPayload(data));
  },
  deleteBook: (id) => axios.delete(`/sach/${id}`),
  searchBooks: async (params) => {
    // params có thể là { search: '...', size: 10 }
    const response = await axios.get('/sach/search', { params });
    return response.data;
  },

  getSuggestBooks: async (keyword) => {
    const response = await axios.get('/sach/suggest', { params: { search: keyword } });
    return response.data;
  },
  //categories
  getCategories: async () => {
    const res = await axios.get('/loaisach');
    const data = normalizeApiResponse(res);
    return Array.isArray(data) ? data.map(mapCategory) : (Array.isArray(data?.data) ? data.data.map(mapCategory) : []);
  },
  addCategory: (data) => axios.post('/loaisach', { ten_loai: data.tenLoai }),
  updateCategory: (id, data) => axios.put(`/loaisach/${id}`, { ten_loai: data.tenLoai }),
  deleteCategory: (id) => axios.delete(`/loaisach/${id}`),
  //user
  getUsers: async () => {
    const res = await axios.get('/nguoidung');
        // console.log("USER RAW:", res.data);
    const data = normalizeApiResponse(res);
    return Array.isArray(data) ? data.map(mapUser) : (Array.isArray(data?.data) ? data.data.map(mapUser) : []);
  },
  getNhanViens: async () => {
    const res = await axios.get('/nguoidung');
    // console.log("USER RAW:", res.data);
    const data = normalizeApiResponse(res);
    return Array.isArray(data) ? data.map(mapUser) : (Array.isArray(data?.data) ? data.data.map(mapUser) : []);
  },
  addUser: (data) => {
    return axios.post('/registerNhanVien', {
      ten_dang_nhap: data.ten_dang_nhap,
      mat_khau: data.mat_khau,
      dia_chi: data.dia_chi,
      mat_khau_confirmation: data.mat_khau,
      email: data.email,
      ten_nhan_vien: data.ten_nhan_vien,
      so_dien_thoai: data.so_dien_thoai,
      chuc_vu: data.chuc_vu,
      loai_nguoi_dung: parseInt(data.loai_nguoi_dung)
    });
  },
  updateUser: (id, data) => axios.put(`/nguoidung/${id}`, {
    ten_khach_hang: data.ten_dang_nhap,
    email: data.email,
    so_dien_thoai: data.so_dien_thoai,
    dia_chi: data.dia_chi
  }),
  deleteUser: (id) => axios.delete(`/nguoidung/${id}`),

  createPosOrder: async (orderData) => {
      // Khớp với Route::post('/adminStoreOrder', ...) trong Laravel api.php
      const response = await axios.post('/adminStoreOrder', orderData); 
      return response.data;
    },
  getOrders: async () => {
    const res = await axios.get('/donhang');
    const data = normalizeApiResponse(res);
    return Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
  },
  getOrderById: async (id) => {
    const res = await axios.get(`/donhang/${id}`);
    const data = normalizeApiResponse(res);
    return data;
  },
    searchOrders: (keyword) =>axios.get('/donhang/search', {params: {keyword}}),
  updateOrderStatus: (id, statusData) => axios.patch(`/donhang/${id}`, statusData),
  getRoles: async () => {
      try {
          const res = await axios.get('/loainguoidung');
          console.log("Dữ liệu Role:", res);
          return normalizeApiResponse(res);
      } catch (error) {
          console.error("Lỗi gọi API Roles:", error);
          throw error;
      }
  },
  findCustomerByPhone: async (phone) => {
      // Sửa từ `/api/nguoidung/search?phone=${phone}` thành `/nguoidung/search?phone=${phone}`
      const response = await axios.get(`/nguoidung/search?phone=${phone}`);
      return response.data;
    },
  
  getPhieuNhap: () =>
    axios.get('/phieunhap'),
  createPhieuNhap: (data) =>
    axios.post('/phieunhap', data),
  getPhieuXuat: () =>
    axios.get('/phieuxuat'),
  createPhieuXuat: (data) =>
    axios.post('/phieuxuat', data),
  getTonKho: () =>
    axios.get('/ton-kho'),

  getTacGia: () =>
    axios.get('/tacgia'),
  getTacGiaById: (id) =>
    axios.get(`/tacgia/${id}`),
  createTacGia: (data) =>
    axios.post('/tacgia', data),
  updateTacGia: (id, data) =>
    axios.put(`/tacgia/${id}`, data),
  deleteTacGia: (id) =>
    axios.delete(`/tacgia/${id}`),
  searchTacGia: (val) =>
    axios.get(`/tacgia/search`, { params: { q: val } }),

  getNhaCungCap: () =>
    axios.get('/nhacungcap'),
  getNhaCungCapById: (id) =>
    axios.get(`/nhacungcap/${id}`),
  createNhaCungCap: (data) =>
    axios.post('/nhacungcap', data),
  updateNhaCungCap: (id, data) =>
    axios.put(`/nhacungcap/${id}`, data),
  deleteNhaCungCap: (id) =>
    axios.delete(`/nhacungcap/${id}`),
  searchNhaCungCap: (val) =>
    axios.get('/nhacungcap/search', {
      params: { q: val }
    }),

    getChienDich() {
      return axios.get('/chiendich');
    },

    createChienDich(data) {
      return axios.post('/chiendich', data);
    },

    updateChienDich(id, data) {
      return axios.put(`/chiendich/${id}`, data);
    },

    deleteChienDich(id) {
      return axios.delete(`/chiendich/${id}`);
    },
    updateChienDichStatus: (id, data) => {
        return axios.put(`/chiendich/${id}/status`, data);
    },
    getMaGiamGia() {
      return axios.get('/magiamgia');
    },

    createMaGiamGia(data) {
        return axios.post('/magiamgia', data);
    },

    updateMaGiamGia(id, data) {
        return axios.put(`/magiamgia/${id}`, data);
    },

    deleteMaGiamGia(id) {
        return axios.delete(`/magiamgia/${id}`);
    },

};

export default AdminAPI;
