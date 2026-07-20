import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Users,
  Layers
} from 'lucide-react';

import { AdminAPI } from '../../services/adminService';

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
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start'
      }}
    >
      <div style={{ color: 'var(--admin-text-muted)' }}>
        <Icon size={20} />
      </div>
    </div>

    <div
      style={{
        fontSize: '24px',
        fontWeight: 500,
        margin: '12px 0 4px',
        color: 'var(--admin-text-head)'
      }}
    >
      {value}
    </div>

    <div
      style={{
        fontSize: '13px',
        color: 'var(--admin-text-muted)',
        fontWeight: 500,
        textTransform: 'uppercase',
        letterSpacing: '0.02em'
      }}
    >
      {label}
    </div>

    {description && (
      <div
        style={{
          fontSize: '11px',
          color: 'var(--admin-text-light)',
          marginTop: '4px'
        }}
      >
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

  useEffect(() => {
    fetchRealData();
  }, []);

  const fetchRealData = async () => {
    try {
      const [booksRes, catsRes, usersRes] = await Promise.all([
        AdminAPI.getBooks({ size: 999 }),
        AdminAPI.getCategories(),
        AdminAPI.getUsers({ size: 999 })
      ]);

      const bookList = booksRes?.content || [];
      const userList = usersRes || [];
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

      setData(prev => ({
        ...prev,
        loading: false
      }));
    }
  };

  if (data.loading) {
    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '16px'
        }}
      >
        {[1, 2, 3].map(i => (
          <div
            key={i}
            className="skeleton"
            style={{
              height: '140px',
              borderRadius: 'var(--admin-radius)'
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="dashboard animate-in">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '16px'
        }}
      >
        <StatCard
          icon={ShoppingBag}
          label="Sản phẩm"
          value={data.totalBooks}
          description="Tổng đầu sách hiện có"
        />

        <StatCard
          icon={Users}
          label="Thành viên"
          value={data.totalUsers}
          description="Khách hàng đăng ký"
        />

        <StatCard
          icon={Layers}
          label="Danh mục"
          value={data.categories.length}
          description="Phân loại hàng hóa"
        />
      </div>
    </div>
  );
};

export default Dashboard;