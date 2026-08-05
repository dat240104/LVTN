import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Users,
  Layers,
  TrendingUp
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer
} from 'recharts';
import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

import { AdminAPI } from '../../services/adminService';

// Cấu hình Laravel Echo kết nối WebSocket (Reverb) - Khởi tạo toàn cục ngoài component
window.Pusher = Pusher;
const echo = new Echo({
  broadcaster: 'reverb',
  key: import.meta.env.VITE_REVERB_APP_KEY,
  wsHost: import.meta.env.VITE_REVERB_HOST,
  wsPort: import.meta.env.VITE_REVERB_PORT ?? 8080,
  forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? 'http') === 'https',
  enabledTransports: ['ws', 'wss'],
});

const StatCard = ({ icon: Icon, label, value, description }) => (
  <div
    style={{
      background: 'var(--admin-bg-pure)',
      padding: '24px',
      borderRadius: 'var(--admin-radius)',
      border: '1px solid var(--admin-divider)',
      position: 'relative'
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div style={{ color: 'var(--admin-text-muted)' }}>
        <Icon size={20} />
      </div>
    </div>
    <div style={{ fontSize: '24px', fontWeight: 500, margin: '12px 0 4px', color: 'var(--admin-text-head)' }}>
      {value}
    </div>
    <div style={{ fontSize: '13px', color: 'var(--admin-text-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.02em' }}>
      {label}
    </div>
    {description && (
      <div style={{ fontSize: '11px', color: 'var(--admin-text-light)', marginTop: '4px' }}>
        {description}
      </div>
    )}
  </div>
);

const Dashboard = () => {
  const [data, setData] = useState({
    books: [],
    users: [],
    categories: [],
    totalBooks: 0,
    totalUsers: 0,
    loading: true
  });
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [timeFilter, setTimeFilter] = useState('day'); // 'day', 'month', 'year'
  const [revenueData, setRevenueData] = useState([]);

  // 1. Hàm lấy dữ liệu thống kê doanh thu (Dùng chung AdminAPI)
    useEffect(() => {
      console.log('🔄 Đang đăng ký lắng nghe channel: admin-dashboard');
      const channel = echo.channel('admin-dashboard');

      channel.listen('.order.created', (e) => {
          console.log('🔥 [WS] Đã nhận được sự kiện order.created:', e);
          console.log('📊 [WS] Giá trị timeFilter hiện tại:', timeFilter);
          
          // Gọi lại API cập nhật biểu đồ
          fetchRevenueData(timeFilter);
      });

      return () => {
          console.log('🧹 Hủy lắng nghe channel admin-dashboard');
          echo.leave('admin-dashboard');
      };
  }, [timeFilter]);

  // Cập nhật luôn trong fetchRevenueData để log dữ liệu trả về từ API
  const fetchRevenueData = async (filterType) => {
    try {
        console.log(`🌐 Đang gọi API lấy doanh thu với type: ${filterType}`);
        const res = await AdminAPI.getRevenueStats(filterType);
        console.log('📥 Dữ liệu doanh thu nhận từ API:', res);

        // Xử lý bóc tách linh hoạt để tránh mọi trường hợp undefined
        const rawData = res?.data?.data || res?.data || res || [];
        setRevenueData(Array.isArray(rawData) ? rawData : []);
    } catch (err) {
        console.error('❌ Fetch Revenue API Error:', err);
    }
};

  // 2. Hàm lấy dữ liệu tổng quan (Sản phẩm, Người dùng, Danh mục)
  const fetchRealData = async () => {
    try {
      const [booksRes, catsRes, usersRes] = await Promise.all([
        AdminAPI.getBooks({ size: 999 }),
        AdminAPI.getCategories(),
        AdminAPI.getUsers({ size: 999 })
      ]);

      const bookList = booksRes?.content || booksRes || [];
      const userList = usersRes?.content || usersRes || [];
      const catList = catsRes || [];

      setData({
        books: bookList,
        users: userList,
        categories: catList,
        totalBooks: bookList.length,
        totalUsers: userList.length,
        loading: false
      });
    } catch (err) {
      console.error('Dashboard Load Error:', err);
      setData(prev => ({ ...prev, loading: false }));
    }
  };

  // Gọi API tổng quan và doanh thu khi load trang
  useEffect(() => {
    fetchRealData();
  }, []);

  // Gọi lại doanh thu khi đổi mốc thời gian (Ngày / Tháng / Năm)
  useEffect(() => {
    fetchRevenueData(timeFilter);
  }, [timeFilter]);

  // 3. Lắng nghe sự kiện Real-time WebSocket (Reverb)
  useEffect(() => {
    const channel = echo.channel('admin-dashboard');

    channel.listen('.order.created', (e) => {
      console.log('🔥 Nhận đơn hàng mới Real-time:', e);
      // Tự động gọi lại API cập nhật biểu đồ ngay lập tức
      fetchRevenueData(timeFilter);
    });

    return () => {
      echo.leave('admin-dashboard');
    };
  }, [timeFilter]);

  if (data.loading) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', padding: '24px' }}>
        {[1, 2, 3].map(i => (
          <div key={i} className="skeleton" style={{ height: '140px', borderRadius: 'var(--admin-radius)' }} />
        ))}
      </div>
    );
  }

  return (
    <div className="dashboard animate-in">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <StatCard icon={ShoppingBag} label="Sản phẩm" value={data.totalBooks} description="Tổng đầu sách hiện có" />
        <StatCard icon={Users} label="Thành viên" value={data.totalUsers} description="Khách hàng đăng ký" />
        <StatCard icon={Layers} label="Danh mục" value={data.categories.length} description="Phân loại hàng hóa" />
      </div>

      <div style={{ background: 'var(--admin-bg-pure)', padding: '24px', borderRadius: 'var(--admin-radius)', border: '1px solid var(--admin-divider)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={20} style={{ color: 'var(--admin-text-head)' }} />
            <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--admin-text-head)', fontWeight: 600 }}>
              Biểu đồ Doanh thu Theo {timeFilter === 'hour' ? 'Giờ' : timeFilter === 'day' ? 'Ngày' : timeFilter === 'month' ? 'Tháng' : 'Năm'}
            </h3>
          </div>

          {/* Thêm nút 'hour' vào đây */}
          <div style={{ display: 'flex', gap: '6px', background: 'var(--admin-bg-mute, #f3f4f6)', padding: '4px', borderRadius: '8px' }}>
            {['hour', 'day', 'month', 'year'].map((type) => (
              <button
                key={type}
                onClick={() => setTimeFilter(type)}
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: 500,
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  background: timeFilter === type ? '#4f46e5' : 'transparent',
                  color: timeFilter === type ? '#fff' : 'var(--admin-text-muted)',
                  textTransform: 'capitalize'
                }}
              >
                {type === 'hour' ? 'Giờ' : type === 'day' ? 'Ngày' : type === 'month' ? 'Tháng' : 'Năm'}
              </button>
            ))}
          </div>
        </div>

        <div style={{ width: '100%', height: 320 }}>
          <ResponsiveContainer>
            <LineChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--admin-divider)" />
              <XAxis dataKey="time" stroke="var(--admin-text-muted)" fontSize={12} />
              <YAxis stroke="var(--admin-text-muted)" fontSize={12} />
              <Tooltip 
                formatter={(value) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value)}
                contentStyle={{ background: 'var(--admin-bg-pure)', border: '1px solid var(--admin-divider)', borderRadius: '8px' }}
              />
              <Line 
                type="monotone" 
                dataKey="revenue" 
                stroke="#4f46e5" 
                strokeWidth={3} 
                dot={{ r: 4 }} 
                activeDot={{ r: 8 }} 
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;