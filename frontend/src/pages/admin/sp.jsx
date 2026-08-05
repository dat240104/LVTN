import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Check } from 'lucide-react';

const SupplierAutocomplete = ({ 
  suppliers = [],          
  value,                   
  onChange,                
  placeholder = "Nhập hoặc chọn nhà cung cấp..."
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const wrapperRef = useRef(null);
  useEffect(() => {
    if (!value) {
      setSearchTerm('');
    } else {
      const selected = suppliers.find(s => (s.nha_cung_cap_id || s.id) === value);
      if (selected) {
        setSearchTerm(selected.ten_nha_cung_cap || selected.ten || '');
      }
    }
  }, [value, suppliers]);
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const filteredSuppliers = suppliers.filter(item => {
    const name = item.ten_nha_cung_cap || item.ten || '';
    const phone = item.so_dien_thoai || item.phone || '';
    const query = searchTerm.toLowerCase();
    return name.toLowerCase().includes(query) || phone.includes(query);
  });
  return (
    <div ref={wrapperRef} style={{ position: 'relative', width: '100%' }}>
      {/* Ô nhập liệu chính */}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <input
          type="text"
          className="form-control"
          placeholder={placeholder}
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
            if (!e.target.value) {
              onChange('', null);
            }
          }}
          onFocus={() => setIsOpen(true)}
          style={{ paddingRight: '32px' }}
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              onChange('', null);
              setIsOpen(false);
            }}
            style={{
              position: 'absolute',
              right: '8px',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#666',
              display: 'flex',
              alignItem: 'center',
              padding: '4px'
            }}
          >
            <X size={14} />
          </button>
        )}
      </div>
      {isOpen && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          marginTop: '4px',
          background: '#fff',
          border: '1px solid var(--admin-divider, #e5e7eb)',
          borderRadius: '4px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          zIndex: 1050,
          maxHeight: '220px',
          overflowY: 'auto'
        }}>
          {filteredSuppliers.length === 0 ? (
            <div style={{ padding: '12px', textAlign: 'center', fontSize: '13px', color: '#888' }}>
              Không tìm thấy nhà cung cấp phù hợp
            </div>
          ) : (
            filteredSuppliers.map((supplier, idx) => {
              const supId = supplier.nha_cung_cap_id || supplier.id;
              const supName = supplier.ten_nha_cung_cap || supplier.ten;
              const supPhone = supplier.so_dien_thoai || supplier.phone;
              const isSelected = supId === value;

              return (
                <div
                  key={`supplier-suggest-${supId || idx}`}
                  onClick={() => {
                    setSearchTerm(supName);
                    onChange(supId, supplier);
                    setIsOpen(false);
                  }}
                  style={{
                    padding: '10px 12px',
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    backgroundColor: isSelected ? 'var(--admin-primary-light, #f0fdf4)' : 'transparent',
                    borderBottom: '1px solid #f9fafb'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = isSelected ? 'var(--admin-primary-light, #f0fdf4)' : 'transparent'}
                >
                  <div>
                    <div style={{ fontWeight: 500, color: '#333' }}>{supName}</div>
                    {supPhone && <div style={{ fontSize: '12px', color: '#666' }}>SĐT: {supPhone}</div>}
                  </div>
                  {isSelected && <Check size={16} style={{ color: 'var(--admin-primary, #16a34a)' }} />}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default SupplierAutocomplete;