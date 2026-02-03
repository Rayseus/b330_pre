import React, { useState, useEffect, useMemo } from "react";

import "bootstrap/dist/css/bootstrap.min.css";
import {
  Modal,
  Container,
  Form,
  Button,
} from "react-bootstrap";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import "./styles.css";

interface Expense {
  id: string;
  amount: number;
  description: string;
  date: string;
  category: string;
}

const CATEGORIES = [
  "Food",
  "Transport",
  "Housing",
  "Utilities",
  "Entertainment",
  "Other",
];

const CATEGORY_COLORS = [
  "#4f77aa",
  "#82ca9d",
  "#ffc658",
  "#ff7c7c",
  "#8884d8",
  "#82d982",
];

const CategoryOptions = () => (
  <>
    {CATEGORIES.map((cat) => (
      <option key={cat} value={cat}>
        {cat}
      </option>
    ))}
  </>
);

function parseLocalDate(dateStr: string) {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day); // local midnight
}

function getWeekRange(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday

  const monday = new Date(date);
  const offsetToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  monday.setDate(date.getDate() + offsetToMonday);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const format = (d: Date) =>
    `${d.getMonth() + 1}-${d.getDate()}-${d.getFullYear()}`;

  return `${format(monday)} to ${format(sunday)}`;
}

function getWeekStartAndEnd(dateStr: string): { start: Date; end: Date } {
  const date = parseLocalDate(dateStr);
  const dayOfWeek = date.getDay(); // 0 (Sun) to 6 (Sat)
  const offsetToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const start = new Date(date);
  start.setDate(date.getDate() + offsetToMonday);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  return { start, end };
}

const App: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [timeScope, setTimeScope] = useState<"week" | "month" | "year" | "daily">(
    "month"
  );
  const [view, setView] = useState<"history" | "chart">("history");
  const [showSuccess, setShowSuccess] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  
  // New state for date filters
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
      return [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
      ].join("-");
    });

  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  
  // New state for daily view
  const [dailyViewMonth, setDailyViewMonth] = useState<string>("");
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  // Fetch expenses on mount
  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      const response = await fetch('http://localhost:3001/expenses');
      const data = await response.json();
      setExpenses(data);
    } catch (error) {
      console.error('Error fetching expenses:', error);
    }
  };

  // Calculate total based on selected period
  const totalSpent = useMemo(() => {
    let filteredExpenses = expenses;
    
    if (timeScope === "week") {
      const { start: weekStart, end: weekEnd } = getWeekStartAndEnd(selectedDate);
      filteredExpenses = expenses.filter((exp) => {
        const expDate = parseLocalDate(exp.date);
        return expDate >= weekStart && expDate <= weekEnd;
      });
    } else if (timeScope === "month") {
      const [year, month] = selectedMonth.split('-');
      filteredExpenses = expenses.filter(exp => {
        const expDate = parseLocalDate(exp.date);
        return expDate.getFullYear() === parseInt(year) && 
               expDate.getMonth() === parseInt(month) - 1;
      });
    } else if (timeScope === "daily") { // Calculate total based on the selected month for daily view
      const [year, month] = dailyViewMonth.split("-");
      filteredExpenses = expenses.filter(exp => {
        const expDate = parseLocalDate(exp.date);
        return expDate.getFullYear() === parseInt(year) &&
              expDate.getMonth() === parseInt(month) - 1;
      });
    } else if (timeScope === "year") {
      filteredExpenses = expenses.filter(exp => {
        const expDate = parseLocalDate(exp.date);
        return expDate.getFullYear() === parseInt(selectedYear);
      });
    }
    
    return filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  }, [expenses, timeScope, selectedMonth, selectedDate, selectedYear]);

  const isChartDataEmpty = () => {
    if (timeScope === "year") {
      return pieData.length === 0 || pieData.every(item => item.value === 0);
    }
    
    if (chartData.length === 0) return true;
    return chartData.every((entry) => entry.total === 0);
  };

  const getEmptyChartMessage = () => {
    switch (timeScope) {
      case "week":
        return "No expenses to display for the selected week.";
      case "month":
        return "No expenses to display for the selected month.";
      case "year":
        return "No expenses to display for the selected year.";
      default:
        return "No expenses to display.";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !description || !date) return;
    try {
      const response = await fetch('http://localhost:3001/expenses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: parseFloat(amount),
          description,
          date,
          category,
        }),
      });
      const { id, message } = await response.json();
      const newExpense: Expense = {
        id: id.toString(),
        amount: parseFloat(amount),
        description,
        date,
        category,
      };
      setExpenses(
        [...expenses, newExpense].sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        )
      );
      setAmount("");
      setDescription("");
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Error adding expense:', error);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetch(`http://localhost:3001/expenses/${id}`, {
        method: 'DELETE',
      });
      setExpenses((prev) => prev.filter((e) => e.id !== id));
    } catch (error) {
      console.error('Error deleting expense:', error);
    }
  };

  const handleEdit = (expense: Expense) => {
    setEditingExpense({ ...expense });
    setShowEditModal(true);
  };

  const handleEditSave = async () => {
    if (!editingExpense) return;
    try {
      await fetch(`http://localhost:3001/expenses/${editingExpense.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: editingExpense.amount,
          description: editingExpense.description,
          date: editingExpense.date,
          category: editingExpense.category,
        }),
      });
      setShowEditModal(false);
      fetchExpenses();
    } catch (error) {
      console.error('Error updating expense:', error);
    }
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const data = payload[0].payload;

    return (
      <div className="base bold">${data.total?.toFixed(2) || "0.00"}</div>
    );
  };

  const CustomPieTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const data = payload[0];
    
    return (
      <div className="base bold">
        {data.name}: ${data.value?.toFixed(2) || "0.00"}
      </div>
    );
  };

  const chartTitle = {
    week: (() => {
        const { start: monday } = getWeekStartAndEnd(selectedDate);
        return `Expenses for Week of ${monday.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        })}`;
      })(),
    month: (() => {
      const [year, month] = selectedMonth.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1);
      return `Six Month Trend ending ${date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
    })(),
    year: `Expenses for ${selectedYear}`,
    daily: (() => {
      const [year, month] = dailyViewMonth.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1);
      return `Daily Expenses for ${date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
    })(),
  }[timeScope];

  const pieData = useMemo(() => {
    let filteredExpenses = expenses;
    if (timeScope === "week") {
      const { start: weekStart, end: weekEnd } = getWeekStartAndEnd(selectedDate);
      
      filteredExpenses = expenses.filter(exp => {
        const expDate = parseLocalDate(exp.date);
        return expDate >= weekStart && expDate <= weekEnd;
      });
    } else if (timeScope === "month") {
      const targetMonth = hoveredMonth || selectedMonth;
      const [year, month] = targetMonth.split('-');
      filteredExpenses = expenses.filter(exp => {
        const expDate = parseLocalDate(exp.date);
        return expDate.getFullYear() === parseInt(year) && 
               expDate.getMonth() === parseInt(month) - 1;
      });
    } else if (timeScope === "daily") { // Pie chart for daily view
      const [year, month] = dailyViewMonth.split("-");
      filteredExpenses = expenses.filter(exp => {
        const expDate = parseLocalDate(exp.date);
        return expDate.getFullYear() === parseInt(year) &&
              expDate.getMonth() === parseInt(month) - 1;
      });
    } else if (timeScope === "year") {
      filteredExpenses = expenses.filter(exp => {
        const expDate = parseLocalDate(exp.date);
        return expDate.getFullYear() === parseInt(selectedYear);
      });
    } 
    
    const categoryTotals: Record<string, number> = {};
    filteredExpenses.forEach(exp => {
      categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;
    });
    
    return Object.entries(categoryTotals)
      .filter(([_, value]) => value > 0)
      .map(([name, value]) => ({ name, value }));
  }, [expenses, timeScope, selectedMonth, selectedDate, selectedYear, dailyViewMonth, hoveredMonth]);

  const chartData = useMemo(() => {
    if (timeScope === "year") return []; // No line chart for yearly view
    
    const map: Record<string, any> = {};
    const initKey = (key: string) => {
      map[key] = { date: key, total: 0 };
    };

    const addExpense = (exp: Expense, key: string) => {
      const entry = map[key];
      entry.total += exp.amount;
    };

    if (timeScope === "week") {
      const { start: weekStart } = getWeekStartAndEnd(selectedDate);
      const days = Array.from({ length: 7 }, (_, i) => {
        const day = new Date(weekStart);
        day.setDate(weekStart.getDate() + i);
        const key = `${day.toLocaleDateString("en-US", { weekday: "short" })} ${day.getMonth() + 1}-${day.getDate()}`;
        return { key, date: new Date(day) };
      });

      for (const { key } of days) initKey(key);

      for (const exp of expenses) {
        const expDate = parseLocalDate(exp.date);
        for (const { key, date } of days) {
          if (expDate.toDateString() === date.toDateString()) {
            addExpense(exp, key);
          }
        }
      }
    } else if (timeScope === "month") {
      const [selectedYear, selectedMonthNum] = selectedMonth.split('-');
      const endMonth = new Date(parseInt(selectedYear), parseInt(selectedMonthNum) - 1);
      
      const months = Array.from({ length: 6 }, (_, i) => {
        const d = new Date(endMonth.getFullYear(), endMonth.getMonth() - (5 - i), 1);
        const key = `${d.toLocaleString("en-US", {
          month: "short",
        })} ${d.getFullYear()}`;
        return { key, year: d.getFullYear(), month: d.getMonth(), monthKey: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` };
      });

      for (const { key } of months) initKey(key);

      for (const exp of expenses) {
        const expDate = parseLocalDate(exp.date);
        const expYear = expDate.getFullYear();
        const expMonth = expDate.getMonth();
        
        for (const { key, year, month, monthKey } of months) {
          if (expYear === year && expMonth === month) {
            addExpense(exp, key);
            map[key].monthKey = monthKey; // Add monthKey for click handling
          }
        }
      }
    } else if (timeScope === "daily") {
      const [year, month] = dailyViewMonth.split('-');
      const daysInMonth = new Date(parseInt(year), parseInt(month), 0).getDate();
      
      const days = Array.from({ length: daysInMonth }, (_, i) => {
        const day = i + 1;
        const key = `${day}`;
        return { key, day, year: parseInt(year), month: parseInt(month) - 1 };
      });

      for (const { key } of days) initKey(key);

      for (const exp of expenses) {
        const expDate = parseLocalDate(exp.date);
        const expYear = expDate.getFullYear();
        const expMonth = expDate.getMonth();
        const expDay = expDate.getDate();
        
        for (const { key, day, year, month } of days) {
          if (expYear === year && expMonth === month && expDay === day) {
            addExpense(exp, key);
          }
        }
      }
    }

    return Object.values(map);
  }, [expenses, timeScope, selectedMonth, selectedDate, dailyViewMonth]);

  interface ChartClickEvent {
  activePayload?: {
    payload: { monthKey?: string };
  }[];
}
  // Handle chart click for monthly view
  const handleChartClick = (data: ChartClickEvent) => {
    if (timeScope === "month" && data && data.activePayload && data.activePayload[0]) {
      const clickedData = data.activePayload[0].payload;
      if (clickedData.monthKey) {
        setDailyViewMonth(clickedData.monthKey);
        setTimeScope("daily");
      }
    }
  };

  // Handle back to monthly view
  const handleBackToMonthly = () => {
    setTimeScope("month");
    setDailyViewMonth("");
    setHoveredMonth(null);
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    const [year, month] = dailyViewMonth.split('-').map(Number);
    const date = new Date(year, month - 1 + (direction === 'next' ? 1 : -1));
    const newMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    setDailyViewMonth(newMonth);
  };

  return (
    <Container fluid className="py-4">
      <h2 className="section-heading">Expense Tracker</h2>
      <div
        className="p-4 mb-4 shadow-sm"
        style={{
          backgroundColor: "#d4f0f733",
          border: "1px solid #d0d5dd",
        }}
      >
        {showSuccess && (
          <div
            style={{
              position: "fixed",
              top: "50%",
              left: "50%",
              transform: "translateX(-50%)",
              backgroundColor: "#d8ecf8",
              color: "#1c3e57",
              border: "1px solid #c2dff1",
              padding: "20px 30px",
              borderRadius: "8px",
              boxShadow: "0 2px 6px rgba(0, 0, 0, 0.08)",
              fontSize: "0.95rem",
              fontWeight: 500,
              zIndex: 9999,
              textAlign: "center",
            }}
          >
            Expense added successfully!
          </div>
        )}

        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Label>Amount ($)</Form.Label>
            <Form.Control
              type="number"
              value={amount}
              onChange={(e) => {
                const val = e.target.value;
                if (parseFloat(val) > 0 || val === "") {
                  setAmount(val);
                }
              }}
              min="0.01"
              step="0.01"
              placeholder="0.00"
              required
            />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Description</Form.Label>
            <Form.Control
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description of the expense"
              required
            />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Date</Form.Label>
            <Form.Control
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              min="2000-01-01"
              max={new Date().toISOString().split("T")[0]}
            />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Category</Form.Label>
            <Form.Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <CategoryOptions />
            </Form.Select>
          </Form.Group>
          <div className="d-flex justify-content-center mt-3">
            <Button
              type="submit"
              style={{
                backgroundColor: "#4f77aa",
                borderColor: "#4f77aa",
                color: "#fff",
                fontWeight: 500,
                fontSize: "0.95rem",
                padding: "8px 20px",
                borderRadius: "8px",
                boxShadow: "0 2px 6px rgba(0, 0, 0, 0.1)",
              }}
            >
              Add Expense
            </Button>
          </div>
        </Form>
      </div>

      <div
        className="p-4 mb-4 shadow-sm"
        style={{
          backgroundColor: "#d4f0f733",
          border: "1px solid #d0d5dd",
        }}
      >
        <div className="view-tabs d-flex mb-4">
          <div
            className={`tab-box ${view === "chart" ? "active" : ""}`}
            onClick={() => setView("chart")}
          >
            Chart
          </div>
          <div
            className={`tab-box ${view === "history" ? "active" : ""}`}
            onClick={() => setView("history")}
          >
            Expenses List
          </div>
        </div>

        {view === "history" ? (
          <>
            <div>
              {expenses.length === 0 ? (
                <p className="mt-2">No expenses added yet.</p>
              ) : (
                <div style={{ maxHeight: "300px", overflowY: "auto" }}>
                  <div className="d-flex flex-column gap-3">
                    {expenses.map((exp) => (
                      <div
                        key={exp.id}
                        className="d-flex justify-content-between align-items-center p-3 rounded shadow-sm"
                        style={{
                          backgroundColor: "#fff",
                          borderRadius: "12px",
                          boxShadow: "0 2px 6px rgba(0, 0, 0, 0.08)",
                          border: "1px solid #e0e0e0",
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 500 }}>
                            {exp.description}
                          </div>
                          <div style={{ fontSize: "0.9em", color: "#6c757d" }}>
                            {exp.date} · {exp.category}
                          </div>
                        </div>
                        <div className="d-flex align-items-center gap-3">
                          <div style={{ fontWeight: "bold", color: "#dc3545" }}>
                            -${exp.amount.toLocaleString("en-IN")}
                          </div>
                          <Button
                            size="sm"
                            onClick={() => handleEdit(exp)}
                            className="btn-outline-hover-primary"
                          >
                            Edit
                          </Button>
                          <Button
                            variant="outline-danger"
                            size="sm"
                            onClick={() => handleDelete(exp.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        ) : null}

<>
          {view === "chart" && (
          <div
            className="px-2 pt-4 pb-2"
            style={{
              backgroundColor: "transparent",
              border: "none",
              boxShadow: "none",
              borderRadius: 0,
            }}
          >
            <div className="text-center mb-3">
              <div
                style={{
                  fontSize: "1.75rem",
                  fontWeight: 600,
                  color: "#333",
                }}
              >
                ${totalSpent.toFixed(2)}
              </div>
              <div style={{ fontSize: "0.9rem", color: "#888" }}>
                Total Spent
              </div>
            </div>

            {/* Time scope selector - hide when in daily view */}
            {timeScope !== "daily" && (
              <div
                className="d-flex justify-content-center mt-2 rounded-pill bg-white shadow-sm"
                style={{
                  padding: "6px 12px",
                  gap: "10px",
                  fontSize: "0.85rem",
                  fontWeight: 500,
                }}
              >
                {[
                  { key: "week", label: "Weekly" },
                  { key: "month", label: "Monthly" },
                  { key: "year", label: "Yearly" },
                ].map(({ key, label }) => (
                  <div
                    key={key}
                    className={`px-3 py-1 rounded-pill ${
                      timeScope === key ? "bg-light border" : ""
                    }`}
                    style={{ cursor: "pointer" }}
                    onClick={() =>
                      setTimeScope(key as "week" | "month" | "year")
                    }
                  >
                    {label}
                  </div>
                ))}
              </div>
            )}

            {/* Back button and Month Navigation for daily view */}
            {timeScope === "daily" && (
              <div className="d-flex justify-content-center align-items-center mt-2 gap-3">
                <Button
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => navigateMonth('prev')}
                  title="Previous Month"
                >
                  &lt;
                </Button>
                
                {/* Month Navigation Control */}
                <div className="d-flex flex-column align-items-center" style={{ minWidth: '150px' }}>
                  <span style={{ fontWeight: 500 }}>
                    {new Date(dailyViewMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </span>
                </div>

                <Button
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => navigateMonth('next')}
                  title="Next Month"
                >
                  &gt;
                </Button>

                <div style={{ borderLeft: '1px solid #ccc', height: '20px', margin: '0 10px' }}></div>

                <Button
                  variant="outline-secondary"
                  size="sm"
                  onClick={handleBackToMonthly}
                  style={{ fontSize: "0.875rem" }}
                >
                  Back to Monthly View
                </Button>
              </div>
            )}

            {/* Date Filters */}
            <div className="d-flex justify-content-center mt-3 gap-3">
              {timeScope === "month" && (
                <Form.Group>
                  <Form.Label style={{ fontSize: "0.875rem", fontWeight: 500 }}>
                    Select Month:
                  </Form.Label>
                  <Form.Control
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    max={new Date().toISOString().slice(0, 7)}
                    style={{ fontSize: "0.875rem" }}
                  />
                </Form.Group>
              )}
              
              {timeScope === "week" && (
                <Form.Group>
                  <Form.Label style={{ fontSize: "0.875rem", fontWeight: 500 }}>
                    Select Week:
                  </Form.Label>
                  <Form.Control
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    max={new Date().toISOString().split("T")[0]}
                    style={{ fontSize: "0.875rem" }}
                  />
                  <div style={{ fontSize: "0.8rem", color: "#555", marginTop: "4px" }}>
                    Week: {getWeekRange(selectedDate)}
                  </div>
                </Form.Group>
              )}
              
              {timeScope === "year" && (
                <Form.Group>
                  <Form.Label style={{ fontSize: "0.875rem", fontWeight: 500 }}>
                    Select Year:
                  </Form.Label>
                  <Form.Select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    style={{ fontSize: "0.875rem" }}
                  >
                    {Array.from({ length: 10 }, (_, i) => {
                      const year = new Date().getFullYear() - i;
                      return (
                        <option key={year} value={year}>
                          {year}
                        </option>
                      );
                    })}
                  </Form.Select>
                </Form.Group>
              )}
            </div>

            {isChartDataEmpty() ? (
              <div
                style={{
                  height: "360px",
                  marginTop: "1rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1rem",
                  color: "#212529",
                  fontWeight: 400,
                }}
              >
                <p className="mb-0">{getEmptyChartMessage()}</p>
              </div>
            ) : (
              <>
                <div
                  className="text-center mt-4 mb-2"
                  style={{ fontSize: "1.1rem", fontWeight: 500 }}
                >
                  {chartTitle}
                </div>
                
                {/* Line Chart for Weekly, Monthly, and Daily */}
                {timeScope !== "year" && (
                  <div style={{ height: "360px", marginTop: "1rem" }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={chartData}
                        margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                        onClick={handleChartClick}
                        onMouseMove={(data: any) => {
                          if (timeScope === "month" && data && data.activePayload && data.activePayload[0]) {
                             const payload = data.activePayload[0].payload;
                             if (payload.monthKey) {
                                 setHoveredMonth(payload.monthKey);
                             }
                          }
                        }}
                        onMouseLeave={() => {
                          if (timeScope === "month") {
                            setHoveredMonth(null);
                          }
                        }}
                      >
                        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                        <YAxis
                          tick={{ fontSize: 12 }}
                          domain={[0, "auto"]}
                          allowDataOverflow={true}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <CartesianGrid vertical={false} strokeDasharray="3 3" />
                        <Line
                          dataKey="total"
                          type="monotone"
                          stroke="#4f77aa"
                          strokeWidth={2.5}
                          dot={false}
                          activeDot={{
                            r: 8,
                            fill: "#4f77aa",
                            stroke: "#fff",
                            strokeWidth: 2,
                            cursor: timeScope === "month" ? "pointer" : "default"
                          }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
                
                {/* Pie Chart */}
                {pieData.length > 0 && (
                  <div style={{ marginTop: timeScope === "year" ? "1rem" : "2rem" }}>
                    <div
                      className="text-center mb-3"
                      style={{ fontSize: "1rem", fontWeight: 500 }}
                    >
                      Expenses by Category
                    </div>
                    <div style={{ height: "300px" }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ name, percent }) => 
                              `${name} ${(percent * 100).toFixed(1)}%`
                            }
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                          >
                            {pieData.map((entry, index) => (
                              <Cell 
                                key={`cell-${index}`} 
                                fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} 
                              />
                            ))}
                          </Pie>
                          <Tooltip content={<CustomPieTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
          )}
        </>
      </div>
      {editingExpense && (
        <Modal show={showEditModal} onHide={() => setShowEditModal(false)}>
          <Modal.Header closeButton>
            <Modal.Title>Edit Expense</Modal.Title>
          </Modal.Header>

          <Form
            onSubmit={(e) => {
              e.preventDefault();
              handleEditSave();
            }}
          >
            <Modal.Body>
              <Form.Group className="mb-3">
                <Form.Label>Date</Form.Label>
                <Form.Control
                  type="date"
                  value={editingExpense.date}
                  onChange={(e) =>
                    setEditingExpense({
                      ...editingExpense,
                      date: e.target.value,
                    })
                  }
                  min="2000-01-01"
                  max={new Date().toISOString().split("T")[0]}
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Description</Form.Label>
                <Form.Control
                  type="text"
                  value={editingExpense.description}
                  onChange={(e) =>
                    setEditingExpense({
                      ...editingExpense,
                      description: e.target.value,
                    })
                  }
                  placeholder="Description of the expense"
                  required
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Amount</Form.Label>
                <Form.Control
                  type="number"
                  value={editingExpense.amount}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setEditingExpense({
                      ...editingExpense,
                      amount: val,
                    });
                  }}
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  required
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Category</Form.Label>
                <Form.Select
                  value={editingExpense.category}
                  onChange={(e) =>
                    setEditingExpense({
                      ...editingExpense,
                      category: e.target.value,
                    })
                  }
                >
                  <CategoryOptions />
                </Form.Select>
              </Form.Group>
            </Modal.Body>

            <Modal.Footer>
              <Button
                variant="outline-secondary"
                onClick={() => setShowEditModal(false)}
              >
                Cancel
              </Button>
              <Button type="submit" className="btn-outline-hover-primary">
                Save Changes
              </Button>
            </Modal.Footer>
          </Form>
        </Modal>
      )}
    </Container>
  );
};

export default App;
