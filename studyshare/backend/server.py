from flask import Flask, request, jsonify, g
from flask_cors import CORS
import sqlite3, jwt, bcrypt, os, time
from functools import wraps
from datetime import datetime

app = Flask(__name__)
CORS(app)

SECRET = os.getenv("JWT_SECRET", "studyshare_super_secret_key_2024")
DB_PATH = os.path.join(os.path.dirname(__file__), "database.sqlite")

# ─── DB ────────────────────────────────────────────────────────────────────────
def get_db():
    db = sqlite3.connect(DB_PATH)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys = ON")
    return db

def init_db():
    db = get_db()
    db.executescript("""
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      avatar TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL
    );
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      type TEXT NOT NULL CHECK(type IN ('exchange','rent')),
      status TEXT DEFAULT 'active' CHECK(status IN ('active','closed')),
      user_id INTEGER NOT NULL,
      category_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );
    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id INTEGER NOT NULL,
      from_user_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending','accepted','rejected')),
      message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE,
      FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_user_id INTEGER NOT NULL,
      to_user_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (from_user_id) REFERENCES users(id),
      FOREIGN KEY (to_user_id) REFERENCES users(id)
    );
    """)
    db.commit()
    db.close()
    print("✅ DB initialized")

# ─── AUTH HELPERS ──────────────────────────────────────────────────────────────
def make_token(user_id, email, role):
    payload = {"id": user_id, "email": email, "role": role, "exp": int(time.time()) + 7*24*3600}
    return jwt.encode(payload, SECRET, algorithm="HS256")

def decode_token(token):
    return jwt.decode(token, SECRET, algorithms=["HS256"])

def auth_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return jsonify({"error": "No token"}), 401
        try:
            g.user = decode_token(header[7:])
        except Exception:
            return jsonify({"error": "Invalid token"}), 403
        return f(*args, **kwargs)
    return wrapper

def row_to_dict(row):
    return dict(row) if row else None

def rows_to_list(rows):
    return [dict(r) for r in rows]

# ─── AUTH ──────────────────────────────────────────────────────────────────────
@app.route("/auth/register", methods=["POST"])
def register():
    d = request.json or {}
    name, email, password = d.get("name",""), d.get("email",""), d.get("password","")
    if not name or not email or not password:
        return jsonify({"error": "All fields are required."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400
    hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    db = get_db()
    try:
        cur = db.execute("INSERT INTO users (name,email,password) VALUES (?,?,?)", (name,email,hashed))
        db.commit()
        uid = cur.lastrowid
        token = make_token(uid, email, "user")
        return jsonify({"token": token, "user": {"id": uid, "name": name, "email": email, "role": "user"}}), 201
    except sqlite3.IntegrityError:
        return jsonify({"error": "Email already registered."}), 409
    finally:
        db.close()

@app.route("/auth/login", methods=["POST"])
def login():
    d = request.json or {}
    email, password = d.get("email",""), d.get("password","")
    if not email or not password:
        return jsonify({"error": "Email and password required."}), 400
    db = get_db()
    user = row_to_dict(db.execute("SELECT * FROM users WHERE email=?", (email,)).fetchone())
    db.close()
    if not user or not bcrypt.checkpw(password.encode(), user["password"].encode()):
        return jsonify({"error": "Invalid credentials."}), 401
    token = make_token(user["id"], user["email"], user["role"])
    return jsonify({"token": token, "user": {"id": user["id"], "name": user["name"], "email": user["email"], "role": user["role"]}})

@app.route("/auth/me", methods=["GET"])
@auth_required
def me():
    db = get_db()
    user = row_to_dict(db.execute("SELECT id,name,email,role,avatar,created_at FROM users WHERE id=?", (g.user["id"],)).fetchone())
    db.close()
    if not user: return jsonify({"error": "Not found"}), 404
    return jsonify({"user": user})

# ─── CATEGORIES ────────────────────────────────────────────────────────────────
@app.route("/categories", methods=["GET"])
def get_categories():
    db = get_db()
    cats = rows_to_list(db.execute("SELECT * FROM categories ORDER BY name").fetchall())
    db.close()
    return jsonify({"categories": cats})

@app.route("/categories", methods=["POST"])
@auth_required
def create_category():
    if g.user.get("role") != "admin":
        return jsonify({"error": "Admin only"}), 403
    name = (request.json or {}).get("name","")
    if not name: return jsonify({"error": "Name required"}), 400
    db = get_db()
    cur = db.execute("INSERT INTO categories (name) VALUES (?)", (name,))
    db.commit(); db.close()
    return jsonify({"id": cur.lastrowid}), 201

# ─── ITEMS ─────────────────────────────────────────────────────────────────────
@app.route("/items", methods=["GET"])
def get_items():
    search = request.args.get("search","")
    category = request.args.get("category","")
    type_ = request.args.get("type","")
    sort = request.args.get("sort","newest")
    query = """SELECT items.*, users.name as user_name, categories.name as category_name
               FROM items LEFT JOIN users ON items.user_id=users.id
               LEFT JOIN categories ON items.category_id=categories.id
               WHERE items.status='active'"""
    params = []
    if search:
        query += " AND (items.title LIKE ? OR items.description LIKE ?)"
        params += [f"%{search}%", f"%{search}%"]
    if category:
        query += " AND items.category_id=?"; params.append(category)
    if type_:
        query += " AND items.type=?"; params.append(type_)
    query += " ORDER BY items.created_at " + ("ASC" if sort=="oldest" else "DESC")
    db = get_db()
    items = rows_to_list(db.execute(query, params).fetchall())
    db.close()
    return jsonify({"items": items})

@app.route("/items/user/<int:user_id>", methods=["GET"])
def get_user_items(user_id):
    db = get_db()
    items = rows_to_list(db.execute(
        "SELECT items.*, categories.name as category_name FROM items LEFT JOIN categories ON items.category_id=categories.id WHERE items.user_id=? ORDER BY items.created_at DESC",
        (user_id,)).fetchall())
    db.close()
    return jsonify({"items": items})

@app.route("/items/<int:item_id>", methods=["GET"])
def get_item(item_id):
    db = get_db()
    item = row_to_dict(db.execute(
        "SELECT items.*, users.name as user_name, categories.name as category_name FROM items LEFT JOIN users ON items.user_id=users.id LEFT JOIN categories ON items.category_id=categories.id WHERE items.id=?",
        (item_id,)).fetchone())
    db.close()
    if not item: return jsonify({"error": "Not found"}), 404
    return jsonify({"item": item})

@app.route("/items", methods=["POST"])
@auth_required
def create_item():
    d = request.json or {}
    title, desc, type_, cat = d.get("title",""), d.get("description",""), d.get("type",""), d.get("category_id")
    if not title or not type_: return jsonify({"error": "Title and type required"}), 400
    db = get_db()
    cur = db.execute("INSERT INTO items (title,description,type,user_id,category_id) VALUES (?,?,?,?,?)",
                     (title, desc, type_, g.user["id"], cat))
    db.commit(); db.close()
    return jsonify({"message": "Created", "id": cur.lastrowid}), 201

@app.route("/items/<int:item_id>", methods=["PUT"])
@auth_required
def update_item(item_id):
    db = get_db()
    item = row_to_dict(db.execute("SELECT * FROM items WHERE id=?", (item_id,)).fetchone())
    if not item: db.close(); return jsonify({"error": "Not found"}), 404
    if item["user_id"] != g.user["id"] and g.user.get("role") == "user":
        db.close(); return jsonify({"error": "Access denied"}), 403
    d = request.json or {}
    db.execute("UPDATE items SET title=?,description=?,type=?,status=?,category_id=? WHERE id=?",
               (d.get("title",item["title"]), d.get("description",item["description"]),
                d.get("type",item["type"]), d.get("status",item["status"]),
                d.get("category_id",item["category_id"]), item_id))
    db.commit(); db.close()
    return jsonify({"message": "Updated"})

@app.route("/items/<int:item_id>", methods=["DELETE"])
@auth_required
def delete_item(item_id):
    db = get_db()
    item = row_to_dict(db.execute("SELECT * FROM items WHERE id=?", (item_id,)).fetchone())
    if not item: db.close(); return jsonify({"error": "Not found"}), 404
    if item["user_id"] != g.user["id"] and g.user.get("role") == "user":
        db.close(); return jsonify({"error": "Access denied"}), 403
    db.execute("DELETE FROM items WHERE id=?", (item_id,))
    db.commit(); db.close()
    return jsonify({"message": "Deleted"})

# ─── REQUESTS ──────────────────────────────────────────────────────────────────
@app.route("/requests", methods=["POST"])
@auth_required
def create_request():
    d = request.json or {}
    item_id = d.get("item_id"); msg = d.get("message","")
    if not item_id: return jsonify({"error": "item_id required"}), 400
    db = get_db()
    item = row_to_dict(db.execute("SELECT * FROM items WHERE id=?", (item_id,)).fetchone())
    if not item: db.close(); return jsonify({"error": "Item not found"}), 404
    if item["user_id"] == g.user["id"]: db.close(); return jsonify({"error": "Cannot request own item"}), 400
    existing = db.execute("SELECT id FROM requests WHERE item_id=? AND from_user_id=?", (item_id, g.user["id"])).fetchone()
    if existing: db.close(); return jsonify({"error": "Already requested"}), 409
    cur = db.execute("INSERT INTO requests (item_id,from_user_id,message) VALUES (?,?,?)", (item_id, g.user["id"], msg))
    db.commit(); db.close()
    return jsonify({"message": "Request sent", "id": cur.lastrowid}), 201

@app.route("/requests", methods=["GET"])
@auth_required
def get_incoming_requests():
    db = get_db()
    reqs = rows_to_list(db.execute(
        "SELECT requests.*,items.title as item_title,users.name as from_user_name FROM requests JOIN items ON requests.item_id=items.id JOIN users ON requests.from_user_id=users.id WHERE items.user_id=? ORDER BY requests.created_at DESC",
        (g.user["id"],)).fetchall())
    db.close()
    return jsonify({"requests": reqs})

@app.route("/requests/my", methods=["GET"])
@auth_required
def get_my_requests():
    db = get_db()
    reqs = rows_to_list(db.execute(
        "SELECT requests.*,items.title as item_title,users.name as owner_name FROM requests JOIN items ON requests.item_id=items.id JOIN users ON items.user_id=users.id WHERE requests.from_user_id=? ORDER BY requests.created_at DESC",
        (g.user["id"],)).fetchall())
    db.close()
    return jsonify({"requests": reqs})

@app.route("/requests/<int:req_id>", methods=["PUT"])
@auth_required
def update_request(req_id):
    status = (request.json or {}).get("status","")
    if status not in ("accepted","rejected"): return jsonify({"error": "Invalid status"}), 400
    db = get_db()
    req = row_to_dict(db.execute("SELECT requests.*,items.user_id as owner_id FROM requests JOIN items ON requests.item_id=items.id WHERE requests.id=?", (req_id,)).fetchone())
    if not req: db.close(); return jsonify({"error": "Not found"}), 404
    if req["owner_id"] != g.user["id"]: db.close(); return jsonify({"error": "Access denied"}), 403
    db.execute("UPDATE requests SET status=? WHERE id=?", (status, req_id))
    db.commit(); db.close()
    return jsonify({"message": f"Request {status}"})

@app.route("/requests/<int:req_id>", methods=["DELETE"])
@auth_required
def delete_request(req_id):
    db = get_db()
    req = row_to_dict(db.execute("SELECT * FROM requests WHERE id=?", (req_id,)).fetchone())
    if not req: db.close(); return jsonify({"error": "Not found"}), 404
    if req["from_user_id"] != g.user["id"] and g.user.get("role") == "user":
        db.close(); return jsonify({"error": "Access denied"}), 403
    db.execute("DELETE FROM requests WHERE id=?", (req_id,))
    db.commit(); db.close()
    return jsonify({"message": "Deleted"})

# ─── MESSAGES ──────────────────────────────────────────────────────────────────
@app.route("/messages/<int:other_id>", methods=["GET"])
@auth_required
def get_messages(other_id):
    me = g.user["id"]
    db = get_db()
    msgs = rows_to_list(db.execute(
        "SELECT messages.*,users.name as from_name FROM messages JOIN users ON messages.from_user_id=users.id WHERE (from_user_id=? AND to_user_id=?) OR (from_user_id=? AND to_user_id=?) ORDER BY created_at ASC",
        (me,other_id,other_id,me)).fetchall())
    db.close()
    return jsonify({"messages": msgs})

@app.route("/messages", methods=["POST"])
@auth_required
def send_message():
    d = request.json or {}
    to_id, content = d.get("to_user_id"), d.get("content","")
    if not to_id or not content: return jsonify({"error": "to_user_id and content required"}), 400
    db = get_db()
    cur = db.execute("INSERT INTO messages (from_user_id,to_user_id,content) VALUES (?,?,?)", (g.user["id"],to_id,content))
    db.commit(); db.close()
    return jsonify({"message": "Sent", "id": cur.lastrowid}), 201

@app.route("/", methods=["GET"])
def index():
    return jsonify({"message": "📚 StudyShare API is running"})

if __name__ == "__main__":
    init_db()
    print("🚀 Server running on http://localhost:5000")
    app.run(port=5000, debug=True)
