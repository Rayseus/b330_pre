# Spend Tracker

A simple full-stack web application for tracking expenses, built with React, TypeScript, and a Node.js + SQLite backend.

## Features

- Add, view, edit, and delete expenses
- Data persists in a local SQLite database
- Filtered by date and categorized by type
- Responsive and clean UI

## Tech Stack

- Frontend: React, TypeScript, CSS
- Backend: Node.js, Express, SQLite
- Database: SQLite (with file-based storage)

## Getting Started

### Prerequisites

- Node.js (v16 or higher recommended)
- npm

### Installation
#### Backend

1. Install backend dependencies:

    ```bash
    # Navigate to the backend directory
    cd backend
    npm install express body-parser cors sqlite3
    ```

2. Seed/Rewrite the database with 100 random expenses

    Initially, the database is empty. This step populates the expenses.db file with 100 randomized entries. You can repopulate the expenses.db file at any time using this step, if needed. (Note: Executing it will overwrite all existing data in the file.)
    
    ```bash
    # Make sure you are in the backend directory:
    node seed.js
    ```

3. Start the backend server
    
    ```bash
    # Make sure you are in the backend directory
    node server.js
    ```
    Once run successfully, you will see the message: Database connected.
    This will run the backend API on http://localhost:3001.

#### Frontend

**Make sure you open a new terminal window or tab for the frontend.**

1. Install frontend dependencies:
    ```bash
    # Navigate to the root directory of the project
    npm install react-scripts
    ```

2. Start the frontend development server

    ```bash
    # Make sure you are in the root directory of the project
    npm start
    ```
    This will run the React app on http://localhost:3000.

## Notes

- All expense data is saved to a local SQLite file (expenses.db) in the backend folder.
- CORS is enabled to allow frontend-backend communication on different ports.
- You can customize categories or database structure in the backend code (db.js and seed.js).




