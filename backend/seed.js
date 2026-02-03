const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Connect to the database
const dbPath = path.join(__dirname, 'expenses.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Database connected');
  }
});

// Category to Description map
const CATEGORIES = {
  Food: ["Groceries", "Restaurant", "Coffee", "Snacks", "Fast Food"],
  Transport: ["Bus Ticket", "Gas", "Uber", "Subway", "Parking"],
  Housing: ["Rent", "Mortgage", "Home Insurance", "Property Tax"],
  Utilities: ["Electricity Bill", "Water Bill", "Internet", "Phone Bill"],
  Entertainment: ["Movie", "Concert", "Streaming", "Games"],
  Other: ["Gift", "Donation", "Medical Expense", "Pet Supplies"]
};

// Utility functions
function getRandomFloat(min, max, decimals = 2) {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

function getRandomDate(start, end) {
  const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  return date.toISOString().split('T')[0]; // YYYY-MM-DD
}

function getRandomCategoryAndDescription() {
  const categories = Object.keys(CATEGORIES);
  const category = categories[Math.floor(Math.random() * categories.length)];
  const descriptions = CATEGORIES[category];
  const description = descriptions[Math.floor(Math.random() * descriptions.length)];
  return { category, description };
}

// Seed data
db.serialize(() => {
  // Ensure the table exists
  db.run(`CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount REAL NOT NULL,
    description TEXT NOT NULL,
    date TEXT NOT NULL,
    category TEXT NOT NULL
  )`, (err) => {
    if (err) {
      console.error("Error creating table:", err.message);
      return;
    }

    // Clear existing data
    db.run("DELETE FROM expenses", (err) => {
      if (err) {
        return console.error("Error clearing table:", err.message);
      }
      console.log("Old data cleared from 'expenses' table.");

      const stmt = db.prepare("INSERT INTO expenses (amount, description, date, category) VALUES (?, ?, ?, ?)");

      for (let i = 0; i < 100; i++) {
        const { category, description } = getRandomCategoryAndDescription();
        const amount = getRandomFloat(5, 200);
        const date = getRandomDate(new Date(2023, 0, 1), new Date());
        stmt.run(amount, description, date, category);
      }

      stmt.finalize(() => {
        console.log("Seeded 100 random expense records into 'expenses' table.");
        db.close();
      });
    });
  });
});
