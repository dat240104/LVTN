import React, { useState } from 'react';
import { NavLink, useNavigate, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, BookOpen, Layers, Users,
  ShoppingCart, LogOut, Package, ChevronLeft, ChevronRight,
  User, ExternalLink, Truck, Database, Tag, Megaphone, Store
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import './AdminLayout.css';
import ChatbotWidget from '../../components/ChatbotWidget';

const NavGroup = ({ title, children, isCollapsed }) => (
  <div style={{ marginBottom: '20px' }}>
    {!isCollapsed && (
      <div style={{
        padding: '0 16px', marginBottom: '8px', fontSize: '11px',
        fontWeight: 600, color: 'var(--admin-text-light)', textTransform: 'uppercase',
        letterSpacing: '0.15em'
      }}>
        {title}
      </div>
    )}
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
      {children}
    </div>
  </div>
);

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const userRole = String(
    user?.role ?? user?.quyen ?? user?.loai_nguoi_dung ?? user?.thong_tin_chi_tiet?.loai_nguoi_dung ?? ''
  ).trim();

  const isStaff = userRole === '3';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (isStaff) return 'Tìm sách & Bán hàng tại quầy';
    if (path === '/admin') return 'Dashboard';
    if (path.includes('/books')) return 'Sản phẩm';
    if (path.includes('/categories')) return 'Danh mục';
    if (path.includes('/users')) return 'Thành viên';
    if (path.includes('/orders')) return 'Đơn hàng';
    return 'Quản trị hệ thống';
  };

  return (
    <div className="admin-wrapper">
      <aside
        className={`admin-sidebar ${isCollapsed ? 'collapsed' : ''}`}
        style={{
          width: isCollapsed ? 'var(--admin-sidebar-collapsed, 72px)' : 'var(--admin-sidebar-w, 240px)',
          overflow: 'visible',
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          display: 'flex',
          flexDirection: 'column',
          zIndex: 40,
        }}
      >
        {/* Nút mũi tên nổi bám cạnh phải sidebar để luôn thấy khi thu gọn */}
        <button
          type="button"
          onClick={() => setIsCollapsed((prev) => !prev)}
          title={isCollapsed ? 'Mở rộng thanh tác vụ' : 'Thu gọn thanh tác vụ'}
          aria-label={isCollapsed ? 'Mở rộng thanh tác vụ' : 'Thu gọn thanh tác vụ'}
          className="sidebar-edge-toggle"
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>

        <div style={{ padding: '20px', marginBottom: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: isCollapsed ? 'center' : 'flex-start', gap: '8px', padding: '10px' }}>
            <Package size={20} color="var(--admin-text-head)" />
            {!isCollapsed && (
              <span style={{
                fontWeight: 500, fontSize: '0.8rem', color: 'var(--admin-text-head)',
                letterSpacing: '0.4em', marginLeft: '8px'
              }}>
                {isStaff ? 'STAFF POS' : 'ADMIN'}
              </span>
            )}
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '0 12px' }}>
          {isStaff ? (
            <NavGroup title="Tác vụ bán hàng" isCollapsed={isCollapsed}>
              <NavLink to="/admin" end className="admin-nav-item" title="Bán hàng tại quầy">
                <Store size={18} />
                {!isCollapsed && <span>Bán hàng tại quầy</span>}
              </NavLink>
            </NavGroup>
          ) : (
            <>
              <NavGroup title="Hệ quản trị" isCollapsed={isCollapsed}>
                <NavLink to="/admin" end className="admin-nav-item" title="Dashboard">
                  <LayoutDashboard size={18} />
                  {!isCollapsed && <span>Dashboard</span>}
                </NavLink>
              </NavGroup>

              <NavGroup title="Cửa hàng" isCollapsed={isCollapsed}>
                <NavLink to="/admin/books" className="admin-nav-item" title="Sản phẩm">
                  <BookOpen size={18} />
                  {!isCollapsed && <span>Sản phẩm</span>}
                </NavLink>
                <NavLink to="/admin/categories" className="admin-nav-item" title="Danh mục">
                  <Layers size={18} />
                  {!isCollapsed && <span>Danh mục</span>}
                </NavLink>
                <NavLink to="/admin/tac-gia" className="admin-nav-item" title="Tác giả">
                  <User size={18} />
                  {!isCollapsed && <span>Tác giả</span>}
                </NavLink>
              </NavGroup>

              <NavGroup title="Khách hàng" isCollapsed={isCollapsed}>
                <NavLink to="/admin/users" className="admin-nav-item" title="Thành viên">
                  <Users size={18} />
                  {!isCollapsed && <span>Thành viên</span>}
                </NavLink>
                <NavLink to="/admin/orders" className="admin-nav-item" title="Đơn hàng">
                  <ShoppingCart size={18} />
                  {!isCollapsed && <span>Đơn hàng</span>}
                </NavLink>
              </NavGroup>

              <NavGroup title="Kho và Nhà Cung Cấp" isCollapsed={isCollapsed}>
                <NavLink to="/admin/phieu-nhap" className="admin-nav-item" title="Nhập Kho">
                  <Package size={18} />
                  {!isCollapsed && <span>Nhập Kho</span>}
                </NavLink>
                <NavLink to="/admin/phieu-xuat" className="admin-nav-item" title="Phiếu Xuất">
                  <Truck size={18} />
                  {!isCollapsed && <span>Phiếu Xuất</span>}
                </NavLink>
                <NavLink to="/admin/nha-cung-cap" className="admin-nav-item" title="Nhà Cung Cấp">
                  <ShoppingCart size={18} />
                  {!isCollapsed && <span>Nhà Cung Cấp</span>}
                </NavLink>
                <NavLink to="/admin/ton-kho" className="admin-nav-item" title="Tồn Kho">
                  <Database size={18} />
                  {!isCollapsed && <span>Tồn Kho</span>}
                </NavLink>
              </NavGroup>

              <NavGroup title="Marketing & Khuyến Mãi" isCollapsed={isCollapsed}>
                <NavLink to="/admin/ma-giam-gia" className="admin-nav-item" title="Mã giảm giá">
                  <Tag size={18} />
                  {!isCollapsed && <span>Mã giảm giá</span>}
                </NavLink>
                <NavLink to="/admin/chien-dich" className="admin-nav-item" title="Chiến dịch">
                  <Megaphone size={18} />
                  {!isCollapsed && <span>Chiến dịch</span>}
                </NavLink>
              </NavGroup>
            </>
          )}
        </div>

        <div style={{ marginTop: 'auto', borderTop: '1px solid var(--admin-divider)', padding: '12px' }}>
          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            title={isCollapsed ? 'Mở rộng' : 'Thu gọn'}
            className="admin-nav-item"
            style={{
              width: '100%',
              marginBottom: '4px',
              justifyContent: isCollapsed ? 'center' : 'flex-start',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            {!isCollapsed && <span>Thu gọn</span>}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            title="Đăng xuất"
            className="admin-nav-item logout-btn"
            style={{
              width: '100%',
              justifyContent: isCollapsed ? 'center' : 'flex-start',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <LogOut size={18} />
            {!isCollapsed && <span>Đăng xuất</span>}
          </button>
        </div>
      </aside>

      <main
        className="admin-main"
        style={{
          marginLeft: isCollapsed ? 'var(--admin-sidebar-collapsed, 72px)' : 'var(--admin-sidebar-w, 240px)',
        }}
      >
        <header className="admin-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {isCollapsed && (
                <button
                  type="button"
                  onClick={() => setIsCollapsed(false)}
                  title="Mở rộng thanh tác vụ"
                  aria-label="Mở rộng thanh tác vụ"
                  className="header-expand-btn"
                >
                  <ChevronRight size={18} />
                </button>
              )}
              <h1 style={{ margin: 0, fontSize: '1rem', fontWeight: 500, color: 'var(--admin-text-head)' }}>
                {getPageTitle()}
              </h1>
            </div>

            <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--admin-text-muted)', textDecoration: 'none', fontSize: '13px', fontWeight: 500 }}
              >
                <ExternalLink size={14} /> Xem Cửa hàng
              </a>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '13px', fontWeight: 500 }}>
                    {user?.ho_ten || user?.ten_dang_nhap || (isStaff ? 'Nhân viên bán hàng' : 'Admin')}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--admin-text-light)' }}>
                    {isStaff ? 'Bộ phận Bán hàng' : 'Quản trị hệ thống'}
                  </div>
                </div>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--admin-bg-ash)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <User size={16} color="var(--admin-primary)" />
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="admin-content">
          <Outlet />
        </div>
      </main>

      <ChatbotWidget />

      <style>{`
        .admin-nav-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 16px;
          color: var(--admin-text-muted);
          text-decoration: none;
          font-size: 14px;
          font-weight: 500;
          border-radius: var(--admin-radius);
          transition: background-color 0.33s cubic-bezier(0.5, 0, 0, 0.75), color 0.33s;
          margin-bottom: 2px;
        }
        .admin-nav-item:hover {
          color: var(--admin-text-head);
          background: var(--admin-bg-ash);
        }
        .admin-nav-item.active {
          color: var(--admin-primary);
          background: rgba(62, 106, 225, 0.08);
          font-weight: 500;
        }
        .sidebar-edge-toggle {
          position: absolute;
          top: 24px;
          right: -12px;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: #ffffff;
          color: var(--admin-text-head, #1e293b);
          border: 1px solid #cbd5e1;
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.12);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          z-index: 50;
        }
        .sidebar-edge-toggle:hover {
          background: #f1f5f9;
          color: var(--admin-primary, #2563eb);
        }
        .header-expand-btn {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          background: #eff6ff;
          color: var(--admin-primary, #2563eb);
          border: 1px solid #bfdbfe;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
        }
        .header-expand-btn:hover {
          background: #dbeafe;
        }
        .logout-btn { color: #5C5E62; }
        .logout-btn:hover { color: #ef4444; background: #fee2e2; }

        @media (max-width: 768px) {
          .admin-sidebar { width: 0; transform: translateX(-100%); }
          .admin-main { margin-left: 0 !important; }
          .sidebar-edge-toggle { display: none; }
        }
      `}</style>
    </div>
  );
};

export default AdminLayout;