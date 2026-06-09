import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

export default function Home() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [type, setType] = useState('');
  const [sort, setSort] = useState('newest');

  const fetchItems = async () => {
    setLoading(true);
    try {
      const params = { sort };
      if (search) params.search = search;
      if (category) params.category = category;
      if (type) params.type = type;
      const res = await api.get('/items', { params });
      setItems(res.data.items);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.get('/categories').then(res => setCategories(res.data.categories));
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchItems, 300);
    return () => clearTimeout(timer);
  }, [search, category, type, sort]);

  const formatDate = (d) => new Date(d).toLocaleDateString('ru-RU');

  return (
    <div>
      <div className="filters">
        <input
          placeholder="🔍 Поиск по объявлениям..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ minWidth: 220 }}
        />
        <select value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">Все категории</option>
          {categories.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select value={type} onChange={e => setType(e.target.value)}>
          <option value="">Все типы</option>
          <option value="exchange">Обмен</option>
          <option value="rent">Аренда</option>
        </select>
        <select value={sort} onChange={e => setSort(e.target.value)}>
          <option value="newest">Сначала новые</option>
          <option value="oldest">Сначала старые</option>
        </select>
      </div>

      <div className="page-header">
        <h1>📋 Объявления {items.length > 0 && <span style={{color:'#64748b', fontSize:'1rem'}}>({items.length})</span>}</h1>
      </div>

      {loading ? (
        <div className="loader">Загрузка...</div>
      ) : items.length === 0 ? (
        <div className="empty">😕 Объявления не найдены</div>
      ) : (
        <div className="item-grid">
          {items.map(item => (
            <Link to={`/items/${item.id}`} key={item.id} className="item-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span className={`badge badge-${item.type}`}>
                  {item.type === 'exchange' ? '🔄 Обмен' : '🕐 Аренда'}
                </span>
                <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{formatDate(item.created_at)}</span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.description || 'Без описания'}</p>
              <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: 8 }}>
                👤 {item.user_name}
                {item.category_name && <span style={{ marginLeft: 8 }}>📂 {item.category_name}</span>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
