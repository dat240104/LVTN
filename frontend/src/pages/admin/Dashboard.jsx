import React, { useState, useEffect, useCallback } from 'react';
import {
  ShoppingBag,
  Users,
  Layers,
  TrendingUp,
  BookOpen,
  PieChart as PieIcon
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

import { AdminAPI } from '../../services/adminService';

window.Pusher = Pusher;

let echoInstance = null;
try {
  const reverbKey = import.meta.env.VITE_REVERB_APP_KEY || import.meta.env.VITE_PUSHER_APP_KEY || 'local_key';
  const wsHost = import.meta.env.VITE_REVERB_HOST || import.meta.env.VITE_PUSHER_HOST || window.location.hostname;
  const wsPort = import.meta.env.VITE_REVERB_PORT || import.meta.env.VITE_PUSHER_PORT || 8080;

  echoInstance = new Echo({
    broadcaster: 'reverb',
    key: reverbKey,
    wsHost: wsHost,
    wsPort: Number(wsPort),
    forceTLS: (import.meta.env.VITE_REVERB_SCHEME || 'http') === 'https',
    enabledTransports: ['ws', 'wss'],
  });
} catch (e) {
  console.warn('⚠️ WebSocket Reverb:', e.message);
}

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const StatCard = ({ icon: Icon, label, value, description }) => (
  <div
    style={{
      background: 'var(--admin-bg-pure, #fff)',
      padding: '20px',
      borderRadius: 'var(--admin-radius, 12px)',
      border: '1px solid var(--admin-divider, #e5e7eb)'
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div style={{ color: 'var(--admin-text-muted, #6b7280)' }}>
        <Icon size={20} />
      </div>
    </div>
    <div style={{ fontSize: '24px', fontWeight: 600, margin: '10px 0 4px', color: 'var(--admin-text-head, #111827)' }}>
      {value}
    </div>
    <div style={{ fontSize: '13px', color: 'var(--admin-text-muted, #6b7280)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.02em' }}>
      {label}
    </div>
    {description && (
      <div style={{ fontSize: '11px', color: 'var(--admin-text-light, #9ca3af)', marginTop: '4px' }}>
        {description}
      </div>
    )}
  </div>
);

const Dashboard = () => {
  const [data, setData] = useState({
    totalBooks: 0,
    totalUsers: 0,
    totalCategories: 0,
    topBooks: [],
    topCategories: [],
    loading: true
  });
  const [timeFilter, setTimeFilter] = useState('day');
  const [revenueData, setRevenueData] = useState([]);

  const fetchRevenueData = useCallback(async (filterType) => {
    try {
      const res = await AdminAPI.getRevenueStats(filterType);
      const rawData = res?.data?.data || res?.data || res || [];
      setRevenueData(Array.isArray(rawData) ? rawData : []);
    } catch (err) {
      console.error('Lỗi doanh thu:', err);
      setRevenueData([]);
    }
  }, []);

  const fetchDashboardData = useCallback(async () => {
    try {
      // 1. Gọi API lấy danh sách Đơn hàng, Sách, Thể loại và Thành viên
      const [ordersRes, booksRes, catsRes, usersRes] = await Promise.all([
        AdminAPI.getOrders(),
        AdminAPI.getBooks({ size: 9999 }),
        AdminAPI.getCategories(),
        AdminAPI.getUsers()
      ]);

      const orderList = Array.isArray(ordersRes) ? ordersRes : (ordersRes?.data || []);
      const bookList = booksRes?.content || (Array.isArray(booksRes) ? booksRes : []);
      const catList = Array.isArray(catsRes) ? catsRes : [];
      const userList = Array.isArray(usersRes) ? usersRes : [];

      // 2. Map nhanh thông tin tất cả các đầu sách hiện có trong DB
      const bookMap = {};
      bookList.forEach(b => {
        const id = String(b.id || b.sach_id || '');
        if (id) {
          bookMap[id] = {
            sach_id: id,
            ten_sach: b.tenSach || b.ten_sach || `Sách #${id}`,
            loai_id: String(typeof b.loaiSach === 'object' ? b.loaiSach.id : (b.loai_sach || b.loai_sach_id || '')),
            da_ban: 0 // Khởi tạo ban đầu lượt bán = 0
          };
        }
      });

      // 3. Lọc lấy các đơn hàng KHÔNG BỊ HỦY
      const validOrders = orderList.filter(o => {
        const st = String(o.trang_thai || '').toUpperCase();
        return st !== 'ĐÃ_HỦY' && st !== 'ĐÃ HỦY' && st !== 'DA_HUY';
      });

      // 4. Gọi chi tiết tất cả các đơn hàng hợp lệ để tính chính xác số bản bán ra
      const orderDetails = await Promise.allSettled(
        validOrders.map(o => AdminAPI.getOrderById(o.don_hang_id || o.id))
      );

      const catSalesMap = {}; // Thống kê thể loại bán chạy

      orderDetails.forEach(res => {
        if (res.status === 'fulfilled' && res.value) {
          const order = res.value?.data || res.value;
          const items = order.chitiet || order.chi_tiet || order.don_hang_items || [];

          items.forEach(item => {
            const sachObj = item.sach || item.Sach || {};
            const sachId = String(item.sach_id || item.sach || sachObj.sach_id || '');
            if (!sachId) return;

            const qty = Number(item.so_luong || item.soluong || 1);

            // Nếu sách chưa có trong bookMap thì tự tạo
            if (!bookMap[sachId]) {
              const ten = sachObj.ten_sach || item.ten_sach || `Sách #${sachId}`;
              const lId = String(sachObj.loai_sach || sachObj.loai_sach_id || '');
              bookMap[sachId] = { sach_id: sachId, ten_sach: ten, loai_id: lId, da_ban: 0 };
            }

            // Cộng dồn chuẩn xác số lượng đã bán vào đối tượng sách
            bookMap[sachId].da_ban += qty;

            // Cộng dồn vào thể loại
            const loaiId = bookMap[sachId].loai_id;
            if (loaiId) {
              catSalesMap[loaiId] = (catSalesMap[loaiId] || 0) + qty;
            }
          });
        }
      });

      // 5. Sắp xếp lấy Top 5 Sách bán chạy nhất chuẩn theo số bản đã bán thực tế
      const topBooks = Object.values(bookMap)
        .sort((a, b) => b.da_ban - a.da_ban)
        .slice(0, 5);

      // 6. Thống kê Top 5 Thể loại bán chạy nhất
      const topCategories = catList.map(c => {
        const cId = String(c.id || c.loai_sach_id);
        const tenLoai = c.tenLoai || c.ten_loai || 'Thể loại';
        
        const totalSold = catSalesMap[cId] || 0;
        const bookCount = bookList.filter(b => {
          const bLoaiId = String(typeof b.loaiSach === 'object' ? b.loaiSach.id : (b.loai_sach || b.loai_sach_id));
          return bLoaiId === cId;
        }).length;

        return {
          ten_loai: tenLoai,
          so_luong: totalSold > 0 ? totalSold : bookCount
        };
      })
      .sort((a, b) => b.so_luong - a.so_luong)
      .slice(0, 5);

      setData({
        totalBooks: bookList.length,
        totalUsers: userList.length,
        totalCategories: catList.length,
        topBooks: topBooks,
        topCategories: topCategories,
        loading: false
      });
    } catch (err) {
      console.error('❌ Lỗi tải dữ liệu Dashboard:', err);
      setData(prev => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  useEffect(() => {
    fetchRevenueData(timeFilter);
  }, [timeFilter, fetchRevenueData]);

  useEffect(() => {
    if (!echoInstance) return;
    try {
      const channel = echoInstance.channel('admin-dashboard');
      channel.listen('.order.created', () => {
        fetchRevenueData(timeFilter);
        fetchDashboardData();
      });
      return () => {
        echoInstance.leave('admin-dashboard');
      };
    } catch (wsErr) {
      console.warn('⚠️ WebSocket Error:', wsErr);
    }
  }, [timeFilter, fetchRevenueData, fetchDashboardData]);

  if (data.loading) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', padding: '24px' }}>
        {[1, 2, 3].map(i => (
          <div key={i} className="skeleton" style={{ height: '120px', borderRadius: '12px' }} />
        ))}
      </div>
    );
  }

  return (
    <div className="dashboard animate-in" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* 1. THỐNG KÊ TỔNG QUAN */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <StatCard icon={ShoppingBag} label="Sản phẩm" value={data.totalBooks} description="Tổng đầu sách trong hệ thống" />
        <StatCard icon={Users} label="Thành viên" value={data.totalUsers} description="Tài khoản khách hàng" />
        <StatCard icon={Layers} label="Thể loại" value={data.totalCategories} description="Phân loại thể loại sách" />
      </div>

      {/* 2. BIỂU ĐỒ DOANH THU THEO NGÀY / THÁNG */}
      <div style={{ background: 'var(--admin-bg-pure, #fff)', padding: '24px', borderRadius: '12px', border: '1px solid var(--admin-divider, #e5e7eb)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={20} style={{ color: '#4f46e5' }} />
            <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--admin-text-head, #111827)', fontWeight: 600 }}>
              Doanh Thu Theo {timeFilter === 'day' ? 'Ngày' : 'Tháng'}
            </h3>
          </div>

          <div style={{ display: 'flex', gap: '6px', background: '#f3f4f6', padding: '4px', borderRadius: '8px' }}>
            {[
              { key: 'day', label: 'Theo Ngày' },
              { key: 'month', label: 'Theo Tháng' }
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => setTimeFilter(item.key)}
                style={{
                  padding: '6px 16px',
                  fontSize: '12px',
                  fontWeight: 500,
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  background: timeFilter === item.key ? '#4f46e5' : 'transparent',
                  color: timeFilter === item.key ? '#fff' : '#6b7280',
                  transition: 'all 0.2s'
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ width: '100%', height: 300 }}>
          <ResponsiveContainer>
            <LineChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="time" stroke="#6b7280" fontSize={12} />
              <YAxis stroke="#6b7280" fontSize={12} />
              <Tooltip 
                formatter={(value) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value)}
                contentStyle={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
              />
              <Line type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 7 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. TOP SÁCH & THỂ LOẠI BÁN CHẠY */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '24px' }}>
        
        {/* TOP SÁCH BÁN CHẠY */}
        <div style={{ background: 'var(--admin-bg-pure, #fff)', padding: '24px', borderRadius: '12px', border: '1px solid var(--admin-divider, #e5e7eb)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <BookOpen size={20} style={{ color: '#10b981' }} />
            <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--admin-text-head, #111827)', fontWeight: 600 }}>
              Top Sách Bán Chạy
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {data.topBooks.length === 0 ? (
              <div style={{ color: '#9ca3af', fontSize: '13px', textAlign: 'center', padding: '20px' }}>Chưa có dữ liệu bán hàng</div>
            ) : (
              data.topBooks.map((book, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: '#f9fafb', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ width: '24px', height: '24px', borderRadius: '50%', background: idx === 0 ? '#fef3c7' : '#f3f4f6', color: idx === 0 ? '#d97706' : '#4b5563', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 600 }}>
                      {idx + 1}
                    </span>
                    <span style={{ fontSize: '14px', fontWeight: 500, color: '#1f2937', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {book.ten_sach}
                    </span>
                  </div>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#10b981' }}>
                    {book.da_ban} bản
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* THỂ LOẠI BÁN CHẠY (BIỂU ĐỒ CỘT) */}
        <div style={{ background: 'var(--admin-bg-pure, #fff)', padding: '24px', borderRadius: '12px', border: '1px solid var(--admin-divider, #e5e7eb)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <PieIcon size={20} style={{ color: '#f59e0b' }} />
            <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--admin-text-head, #111827)', fontWeight: 600 }}>
              Thể Loại Bán Chạy
            </h3>
          </div>

          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={data.topCategories} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
                <XAxis type="number" stroke="#6b7280" fontSize={11} />
                <YAxis dataKey="ten_loai" type="category" stroke="#6b7280" fontSize={12} width={100} />
                <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }} />
                <Bar dataKey="so_luong" radius={[0, 4, 4, 0]}>
                  {data.topCategories.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;