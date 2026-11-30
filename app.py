
from flask import Flask, render_template, jsonify, request, g
import sqlite3

app = Flask(__name__)
db_location = 'var/fish.db'  # Stores the database location


def get_db():
    db = getattr(g, 'db', None)
    if db is None:
        db = sqlite3.connect(db_location)  # Opens the database
        g.db = db
    return db


@app.teardown_appcontext
def close_db(exception):
    db = getattr(g, 'db', None)
    if db is not None:
        db.close()  # Closes the connection


def init_db():
    with app.app_context():
        db = get_db()

        with app.open_resource('schema.sql', mode='r') as file:
            db.cursor().executescript(file.read())  # Creates the tables

        with app.open_resource('data.sql', mode='r') as file:
            db.cursor().executescript(file.read())  # Adds the survey data

        db.commit()


@app.route('/')
def home():
    return render_template('home.html')


@app.route('/dashboard/')
def dashboard():
    return render_template('dashboard.html')


@app.route('/about/')
def about():
    return render_template('about.html')


def get_filters():
    year = request.args.get('year', 'All')  # Reads the selected filters
    site = request.args.get('site', 'All')
    species = request.args.get('species', 'All')

    conditions = []
    values = []

    if year != 'All':
        conditions.append('year = ?')
        values.append(year)

    if site != 'All':
        conditions.append('site = ?')
        values.append(site)

    if species != 'All':
        conditions.append('species = ?')
        values.append(species)

    where = ''
    if conditions:
        where = ' WHERE ' + ' AND '.join(conditions)  # Builds the SQL conditions

    return where, values


@app.route('/api/counts')
def fish_counts():
    where, values = get_filters()
    sql = 'SELECT site_id, site, year, species, count FROM counts' + where
    rows = get_db().execute(sql, values).fetchall()  # Gets matching fish counts

    fish = []
    for row in rows:
        fish.append({
            'site_id': row[0],
            'site': row[1],
            'year': row[2],
            'species': row[3],
            'count': int(row[4])
        })

    return jsonify(fish)  # Sends the results as JSON


@app.route('/api/lengths')
def fish_lengths():
    where, values = get_filters()
    sql = 'SELECT site, year, species, length FROM lengths' + where
    rows = get_db().execute(sql, values).fetchall()  # Gets matching lengths

    fish = []
    for row in rows:
        fish.append({
            'site': row[0],
            'year': row[1],
            'species': row[2],
            'length': int(row[3])
        })

    return jsonify(fish)  # Sends the results as JSON
