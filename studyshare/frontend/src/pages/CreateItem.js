import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';

export default function CreateItem() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', type: 'exchange', category_id: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/categories').then(res => setCategories(res.data.categories));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title) return toast.error('Введите название');
    setLoading(true);
    try {
      const res = await api.post('/items', form);
      toast.success('Объявление создано!');
      navigate(`/items/${res.data.id}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Ошибка');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <div className="card">
        <h2 style={{ marginBottom: 8 }}>📝 Новое объявление</h2>
        <p style={{ color: '#64748b', marginBottom: 24 }}>Разместите учебную вещь для обмена или аренды</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Название *</label>
            <input placeholder="Например: Учебник по физике, Конспекты по математике..." value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })} />
          </div>

          <div className="form-group">
            <label>Описание</label>
            <textarea placeholder="Состояние вещи, условия обмена/аренды..." value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="form-group">
            <label>Тип *</label>
            <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
              <option value="exchange">🔄 Обмен</option>
              <option value="rent">🕐 Аренда</option>
            </select>
          </div>

          <div className="form-group">
            <label>Категория</label>
            <select value={form.category_id} onChange={e => setForm({ ...form, category_id: e.target.value })}>
              <option value="">— Выберите категорию —</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <button type="button" className="btn btn-outline" onClick={() => navigate(-1)}>Отмена</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Создаём...' : 'Опубликовать'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
