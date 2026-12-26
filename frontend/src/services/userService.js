import { userAxios as axios } from '../axiosClient';

// ================= TÀI KHOẢN (NGƯỜI DÙNG) =================
export const userAPI = {
  login: (credentials) => axios.post('/login', credentials),
  register: (userData) => axios.post('/register', userData),
  getProfile: (id) => {
      return axios.get(`/nguoidung/${id}`);
  },
  updateProfile: (id, data) => axios.put(`/nguoidung/${id}`, data),
};

// ================= QUẢN LÝ SÁCH =================
export const bookAPI = {
  getAll: (params) => axios.get('/sach', { params }),
  getDetail: (id) => axios.get(`/sach/${id}`),
  getFiltered: (params) => axios.get('/sach/filter', { params }),
  search: (params) => axios.get('/sach/search', { params }),
  suggest: (keyword) => axios.get(`/sach/suggest?q=${keyword}`),
};

// ================= QUẢN LÝ DANH MỤC =================
export const categoryAPI = {
  getAll: () => axios.get('/loaisach'),
};

// ================= GIỎ HÀNG =================
export const cartAPI = {
  getCart: () => axios.get('/giohang'),
  addToCart: (data) => axios.post('/chitietgiohang/them', data),
  updateQuantity: (sach, so_luong) => axios.put(`/chitietgiohang/${sach}`, { so_luong }),
  removeItem: (sach) => axios.delete(`/chitietgiohang/${sach}`),
};

// ================= ĐƠN HÀNG =================
export const orderAPI = {
    checkout: async (data) => {
        return await axios.post('/checkout', data);
    },
    initTrans: async (data) => {
        return await axios.post('/donhang/initTrans', data);
    },
    cancelExpiredOrder: (id) => axios.post(`/donhang/cancel-expired/${id}`),
    checkPaymentStatus: async (tempSessionId) => {
        return await axios.get(`/donhang/status-trans/${tempSessionId}`);
    },
    getOrders: async () => {
        return await axios.get('/donhang');
    },
    getOrderDetail: async (id) => {
        return await axios.get(`/donhang/${id}`);
    },
    cancelOrder: async (id) => {
        return await axios.delete(`/donhang/${id}`);
    },
};
export const couponAPI = {
    getAvailableCoupons: () =>
        axios.get('/magiamgia/available'),
    checkCoupon: (code) =>
        axios.get(`/magiamgia/check/${code}`)
};
export const recommendationAPI = {
  getRecommendations: (prompt, history = []) =>
    axios.post('/recommend', { prompt, history }),
};
const userService = { userAPI, bookAPI, categoryAPI, cartAPI, orderAPI, couponAPI,recommendationAPI };
export default userService;