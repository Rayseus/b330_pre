const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'expenses.db'), (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Database connected');
  }
});

// Initialize the table
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount REAL NOT NULL,
    description TEXT NOT NULL,
    date TEXT NOT NULL,
    category TEXT NOT NULL
  )`);
});

module.exports = {
  addExpense: (expense, callback) => {
    db.run('INSERT INTO expenses (amount, description, date, category) VALUES (?, ?, ?, ?)',
      [expense.amount, expense.description, expense.date, expense.category],
      function(err) {
        if (err) {
          return callback(err);
        }
        callback(null, this.lastID);
      }
    );
  },
  getExpenses: (callback) => {
    db.all('SELECT * FROM expenses ORDER BY date DESC', [], callback);
  },
  getExpenseById: (id, callback) => {
    db.get('SELECT * FROM expenses WHERE id = ?', [id], callback);
  },
  updateExpense: (id, expense, callback) => {
    db.run('UPDATE expenses SET amount = ?, description = ?, date = ?, category = ? WHERE id = ?',
      [expense.amount, expense.description, expense.date, expense.category, id],
      callback
    );
  },
  deleteExpense: (id, callback) => {
    db.run('DELETE FROM expenses WHERE id = ?', [id], callback);
  }
};