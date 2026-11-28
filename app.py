
from flask import Flask, g, render_template, jsonify
import sqlite3

app = Flask(__name__)
db_location = 'var/fish.db'  # Location of our database

def get_db():
    db = getattr(g, 'db', None)  # Check for an existing connection
    if db is None:
        db = sqlite3.connect(db_location)  # Connect to fish.db
        g.db = db  # Store the connection
    return db

@app.teardown_appcontext  # Run when Flask finishes using the connection
def close_db_connection(exception):
    db = getattr(g, 'db', None)
    if db is not None:
        db.close()  # Close the database connection


def init_db():
    with app.app_context():  # Allow access to Flask's application
        db = get_db()

        # Create the database table
        with app.open_resource('schema.sql', mode='r') as f:
            db.cursor().executescript(f.read())

        # Add our fish survey records
        with app.open_resource('data.sql', mode='r') as f:
            db.cursor().executescript(f.read())

        db.commit()  # Save the changes


@app.route('/')
def home():
    return render_template('home.html')


@app.route("/dashboard/")
def dashboard():
    return render_template("dashboard.html")  # Display dashboard page


@app.route("/api/counts")
def fish_counts():
    db = get_db()  # Connect to our SQLite database

    sql = "SELECT site_id, site, year, species, count FROM counts"
    rows = db.cursor().execute(sql).fetchall()  # Retrieve fish records

    fish = []

    for row in rows:
        fish.append({
            "site_id": row[0],
            "site": row[1],
            "year": row[2],
            "species": row[3],
            "count": int(row[4])
        })

    return jsonify(fish)  # Return the records as JSON


@app.route('/api/lengths')
def fish_lengths():
    db = get_db()  # Connect to our SQLite database

    sql = "SELECT site, year, species, length FROM lengths"
    rows = db.cursor().execute(sql).fetchall()  # Retrieve fish lengths

    fish = []

    for row in rows:
        fish.append({
            "site": row[0],
            "year": row[1],
            "species": row[2],
            "length": row[3]
        })

    return jsonify(fish)  # Return fish lengths as JSON


@app.route('/about/')
def about():
    return render_template('about.html')

    
