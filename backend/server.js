const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = 3001;

app.use(bodyParser.json());
app.use(cors()); // Enable CORS if frontend and backend are on different ports

// Routes
app.post('/expenses', (req, res) => {
  const { amount, description, date, category } = req.body;
  db.addExpense({ amount, description, date, category }, (err, id) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to add expense' });
    }
    res.json({ id, message: 'Expense added successfully' });
  });
});

app.get('/expenses', (req, res) => {
  db.getExpenses((err, expenses) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to retrieve expenses' });
    }
    res.json(expenses);
  });
});

app.get('/expenses/:id', (req, res) => {
  const id = req.params.id;
  db.getExpenseById(id, (err, expense) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to retrieve expense' });
    }
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    res.json(expense);
  });
});

app.put('/expenses/:id', (req, res) => {
  const id = req.params.id;
  const { amount, description, date, category } = req.body;
  db.updateExpense(id, { amount, description, date, category }, (err) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to update expense' });
    }
    res.json({ message: 'Expense updated successfully' });
  });
});

app.delete('/expenses/:id', (req, res) => {
  const id = req.params.id;
  db.deleteExpense(id, (err) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to delete expense' });
    }
    res.json({ message: 'Expense deleted successfully' });
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});