import sqlite3, bcrypt, os, sys

DB_PATH = os.path.join(os.path.dirname(__file__), "database.sqlite")

# Init tables first
exec(open(os.path.join(os.path.dirname(__file__), "server.py")).read().split("if __name__")[0])
init_db()

db = sqlite3.connect(DB_PATH)

categories = ['Учебники', 'Конспекты', 'Калькуляторы', 'Ноутбуки', 'Методички', 'Другое']
for c in categories:
    try: db.execute("INSERT INTO categories (name) VALUES (?)", (c,))
    except: pass

users = [
    ("Алексей Иванов", "admin@studyshare.ru", "admin123", "admin"),
    ("Мария Петрова", "maria@mail.ru", "password123", "user"),
    ("Дмитрий Сидоров", "dmitry@mail.ru", "password123", "user"),
    ("Анна Козлова", "anna@mail.ru", "password123", "moderator"),
]
for name, email, pwd, role in users:
    hashed = bcrypt.hashpw(pwd.encode(), bcrypt.gensalt()).decode()
    try: db.execute("INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)", (name,email,hashed,role))
    except: pass

db.commit()

items = [
    ("Высшая математика — Фихтенгольц", "Том 1, в отличном состоянии", "exchange", 2, 1),
    ("Конспект по физике (1 курс)", "Подробные записи лекций за семестр", "exchange", 3, 2),
    ("Графический калькулятор Casio", "Аренда на время сессии", "rent", 2, 3),
    ("Ноутбук для курсовой", "Доступен в выходные дни", "rent", 4, 4),
    ("Методичка по химии", "Лабораторные работы, 2 курс", "exchange", 3, 5),
    ("Сопромат — задачник", "Мищенко, много решённых задач", "exchange", 4, 1),
]
for title, desc, type_, uid, cat in items:
    try: db.execute("INSERT INTO items (title,description,type,user_id,category_id) VALUES (?,?,?,?,?)", (title,desc,type_,uid,cat))
    except: pass

db.execute("INSERT OR IGNORE INTO requests (item_id,from_user_id,message) VALUES (1,3,'Хочу обменяться!')")
db.execute("INSERT OR IGNORE INTO requests (item_id,from_user_id,message) VALUES (3,4,'Нужен на 2 недели')")
db.commit()
db.close()

print("✅ Seed complete!")
print()
print("👤 Test accounts:")
print("  admin@studyshare.ru  / admin123   (admin)")
print("  maria@mail.ru        / password123")
print("  dmitry@mail.ru       / password123")
print("  anna@mail.ru         / password123 (moderator)")
