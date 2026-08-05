import React, { useEffect, useState } from "react";
import {
  Package,
  AlertTriangle,
  Archive,
  BookOpen
} from "lucide-react";
import AdminPagination from "../../components/admin/AdminPagination";
import { AdminAPI } from "../../services/adminService";

const StatCard = ({ icon: Icon, label, value, description }) => (
  <div
    style={{
      background: "var(--admin-bg-pure)",
      padding: "24px",
      borderRadius: "var(--admin-radius)",
      border: "1px solid var(--admin-divider)"
    }}
  >
    <Icon
      size={20}
      style={{
        color: "var(--admin-text-muted)"
      }}
    />

    <div
      style={{
        fontSize: "26px",
        fontWeight: 600,
        marginTop: "12px"
      }}
    >
      {value}
    </div>

    <div
      style={{
        fontSize: "13px",
        color: "var(--admin-text-muted)",
        marginTop: "4px"
      }}
    >
      {label}
    </div>

    <div
      style={{
        fontSize: "12px",
        color: "var(--admin-text-light)",
        marginTop: "4px"
      }}
    >
      {description}
    </div>
  </div>
);

const Tonkhomanagerment = () => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const pageSize = 6;
  const [inventoryStats, setInventoryStats] = useState({
      totalStock: 0,
      totalBooks: 0,
      lowStock: 0,
      outOfStock: 0
    });
  useEffect(() => {
    fetchInventory();
  }, [currentPage]);

  const fetchInventory = async () => {
  try {
    setLoading(true);

    const [booksRes, inventoryRes] = await Promise.all([
          AdminAPI.getBooks({
            page: currentPage,
            size: pageSize
          }),
          AdminAPI.getTonKho()
      ]);
      setBooks(booksRes?.content || []);
      setTotalPages(
        booksRes?.totalPages || 0
      );
      const inventory = inventoryRes.data?.data || inventoryRes.data || [];
      const getStock = (item) =>
      Number(
        item.so_luong_ton ??
        item.so_luong ??
        item.soLuong ??
        0
      );
    setInventoryStats({
      totalStock: inventory.reduce(
        (sum, item) => sum + getStock(item),
        0
      ),

      totalBooks: inventory.length,

      lowStock: inventory.filter(
        item => {
          const qty = getStock(item);
          return qty > 0 && qty < 5;
        }
      ).length,

      outOfStock: inventory.filter(
        item => getStock(item) === 0
      ).length
    });
    } catch (error) {
      console.error("Lỗi tải tồn kho:", error);
    } finally {
      setLoading(false);
    }
  };
  const lowStockBooks = books.filter(
    item =>
      Number(item.soLuong) > 0 &&
      Number(item.soLuong) < 5
  );

  const outOfStockBooks = books.filter(
    item => Number(item.soLuong) === 0
  );

  return (
    <div className="animate-in">
      <div
        style={{
          marginBottom: "24px"
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: "24px",
            fontWeight: 600
          }}
        >
          Quản lý tồn kho
        </h2>

        <p
          style={{
            marginTop: "6px",
            color: "var(--admin-text-muted)"
          }}
        >
          Theo dõi số lượng sách trong kho
        </p>
      </div>

      {/* Thống kê */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit,minmax(250px,1fr))",
          gap: "16px",
          marginBottom: "24px"
        }}
      >
        <StatCard
          icon={Package}
          label="Tổng tồn kho"
          value={inventoryStats.totalStock.toLocaleString()}
          description="Tổng số lượng sách"
        />

        <StatCard
          icon={BookOpen}
          label="Đầu sách"
          value={inventoryStats.totalBooks}
          description="Tổng sản phẩm"
        />

        <StatCard
          icon={AlertTriangle}
          label="Sắp hết hàng"
          value={inventoryStats.lowStock}
          description="Dưới 5 sản phẩm"
        />

        <StatCard
          icon={Archive}
          label="Hết hàng"
          value={inventoryStats.outOfStock}
          description="Cần nhập thêm"
        />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "2fr 1fr",
          gap: "24px"
        }}
      >
        {/* Danh sách tồn kho */}
        <div
          style={{
            background: "var(--admin-bg-pure)",
            borderRadius: "var(--admin-radius)",
            border: "1px solid var(--admin-divider)"
          }}
        >
          <div
            style={{
              padding: "20px",
              borderBottom:
                "1px solid var(--admin-divider)"
            }}
          >
            <h3
              style={{
                margin: 0
              }}
            >
              Danh sách tồn kho
            </h3>
          </div>

          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Sách</th>
                  <th>Giá</th>
                  <th className="text-center">
                    Tồn kho
                  </th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan="3"
                      style={{
                        textAlign: "center",
                        padding: "30px"
                      }}
                    >
                      Đang tải...
                    </td>
                  </tr>
                ) : books.length === 0 ? (
                  <tr>
                    <td
                      colSpan="3"
                      style={{
                        textAlign: "center",
                        padding: "30px"
                      }}
                    >
                      Không có dữ liệu
                    </td>
                  </tr>
                ) : (
                  books.map(book => (
                    <tr key={book.id}>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px"
                          }}
                        >
                          <div
                            style={{
                              width: "40px",
                              height: "56px",
                              overflow: "hidden",
                              borderRadius: "4px",
                              background: "#f5f5f5"
                            }}
                          >
                            {book.anhBia && (
                              <img
                                src={book.anhBia}
                                alt=""
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover"
                                }}
                              />
                            )}
                          </div>

                          <div>
                            <div
                              style={{
                                fontWeight: 500
                              }}
                            >
                              {book.tenSach}
                            </div>

                            <div
                              style={{
                                fontSize: "12px",
                                color:
                                  "var(--admin-text-muted)"
                              }}
                            >
                              {book.tacGia?.ten}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td>
                        {Number(
                          book.gia || 0
                        ).toLocaleString()}
                        đ
                      </td>

                      <td className="text-center">
                        <span
                          style={{
                            fontWeight: 600,
                            color:
                              Number(book.soLuong) < 5
                                ? "#dc2626"
                                : "#16a34a"
                          }}
                        >
                          {book.soLuong}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <AdminPagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
        {/* Cảnh báo */}
        <div
          style={{
            background: "var(--admin-bg-pure)",
            borderRadius: "var(--admin-radius)",
            border: "1px solid var(--admin-divider)",
            padding: "20px"
          }}
        >
          <h3
            style={{
              marginTop: 0,
              marginBottom: "20px",
              color: "#dc2626"
            }}
          >
            Cảnh báo tồn kho thấp
          </h3>

          {lowStockBooks.length === 0 ? (
            <p
              style={{
                color:
                  "var(--admin-text-muted)"
              }}
            >
              Không có sản phẩm sắp hết hàng.
            </p>
          ) : (
            lowStockBooks.map(book => (
              <div
                key={book.id}
                style={{
                  padding: "12px",
                  border: "1px solid #fee2e2",
                  borderRadius: "8px",
                  marginBottom: "10px",
                  background: "#fef2f2"
                }}
              >
                <div
                  style={{
                    fontWeight: 600
                  }}
                >
                  {book.tenSach}
                </div>

                <div
                  style={{
                    color: "#dc2626",
                    fontSize: "13px"
                  }}
                >
                  Còn {book.soLuong} sản phẩm
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Tonkhomanagerment;