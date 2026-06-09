require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./config/database');

setTimeout(() => {
  console.log('🌱 Seeding database...');

  // Categories
  const categories = ['Учебники', 'Конспекты', 'Калькуляторы', 'Ноутбуки', 'Методички', 'Другое'];
  categories.forEach(name => {
    db.run('INSERT OR IGNORE INTO categories (name) VALUES (?)', [name]);
  });

  // Users
  const users = [
    { name: 'Алексей Иванов', email: 'admin@studyshare.ru', password: 'admin123', role: 'admin' },
    { name: 'Мария Петрова', email: 'maria@mail.ru', password: 'password123', role: 'user' },
    { name: 'Дмитрий Сидоров', email: 'dmitry@mail.ru', password: 'password123', role: 'user' },
    { name: 'Анна Козлова', email: 'anna@mail.ru', password: 'password123', role: 'moderator' },
  ];

  let insertedUsers = 0;
  users.forEach((u, i) => {
    const hashed = bcrypt.hashSync(u.password, 10);
    db.run(
      'INSERT OR IGNORE INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [u.name, u.email, hashed, u.role],
      function () {
        insertedUsers++;
        if (insertedUsers === users.length) {
          seedItems();
        }
      }
    );
  });

  function seedItems() {
    const items = [
      { title: 'Высшая математика — Фихтенгольц', description: 'Том 1, в отличном состоянии', type: 'exchange', user_id: 2, category_id: 1 },
      { title: 'Конспект по физике (1 курс)', description: 'Подробные записи лекций за семестр', type: 'exchange', user_id: 3, category_id: 2 },
      { title: 'Графический калькулятор Casio', description: 'Аренда на время сессии', type: 'rent', user_id: 2, category_id: 3 },
      { title: 'Ноутбук для курсовой', description: 'Доступен в выходные дни', type: 'rent', user_id: 4, category_id: 4 },
      { title: 'Методичка по химии', description: 'Лабораторные работы, 2 курс', type: 'exchange', user_id: 3, category_id: 5 },
      { title: 'Сопромат — задачник', description: 'Мищенко, много решённых задач', type: 'exchange', user_id: 4, category_id: 1 },
    ];

    items.forEach(item => {
      db.run(
        'INSERT OR IGNORE INTO items (title, description, type, user_id, category_id) VALUES (?, ?, ?, ?, ?)',
        [item.title, item.description, item.type, item.user_id, item.category_id]
      );
    });

    // Sample requests
    db.run("INSERT OR IGNORE INTO requests (item_id, from_user_id, message) VALUES (1, 3, 'Хочу обменяться!')");
    db.run("INSERT OR IGNORE INTO requests (item_id, from_user_id, message) VALUES (3, 4, 'Нужен на 2 недели')");

    console.log('✅ Seed complete!');
    console.log('');
    console.log('👤 Test accounts:');
    console.log('  admin@studyshare.ru  / admin123   (admin)');
    console.log('  maria@mail.ru        / password123');
    console.log('  dmitry@mail.ru       / password123');
    console.log('  anna@mail.ru         / password123 (moderator)');
    process.exit(0);
  }
}, 500);
