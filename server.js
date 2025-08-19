const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Database Configuration
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'expense_tracker',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

const pool = mysql.createPool(dbConfig);

// Authentication Middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.sendStatus(401);
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

// Routes

// User Registration
app.post('/api/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        
        // Validate input
        if (!username || !email || !password) {
            return res.status(400).json({ error: 'All fields are required' });
        }
        
        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Insert user
        const [result] = await pool.execute(
            'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
            [username, email, hashedPassword]
        );
        
        res.status(201).json({ message: 'User created successfully', userId: result.insertId });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            res.status(400).json({ error: 'Username or email already exists' });
        } else {
            res.status(500).json({ error: 'Internal server error' });
        }
    }
});

// User Login
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        // Get user from database
        const [rows] = await pool.execute(
            'SELECT id, username, email, password_hash FROM users WHERE username = ?',
            [username]
        );
        
        if (rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        const user = rows[0];
        
        // Verify password
        const passwordMatch = await bcrypt.compare(password, user.password_hash);
        if (!passwordMatch) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id, username: user.username },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get All Transactions
app.get('/api/transactions', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.execute(
            `SELECT t.*, c.name as category_name 
             FROM transactions t 
             LEFT JOIN categories c ON t.category_id = c.id 
             WHERE t.user_id = ? 
             ORDER BY t.date DESC`,
            [req.user.userId]
        );
        
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch transactions' });
    }
});

// Add Transaction
app.post('/api/transactions', authenticateToken, async (req, res) => {
    try {
        const { date, description, category_id, type, amount } = req.body;
        
        // Validate input
        if (!date || !description || !category_id || !type || !amount) {
            return res.status(400).json({ error: 'All fields are required' });
        }
        
        const [result] = await pool.execute(
            'INSERT INTO transactions (user_id, date, description, category_id, type, amount) VALUES (?, ?, ?, ?, ?, ?)',
            [req.user.userId, date, description, category_id, type, amount]
        );
        
        res.status(201).json({ message: 'Transaction added successfully', id: result.insertId });
    } catch (error) {
        res.status(500).json({ error: 'Failed to add transaction' });
    }
});

// Update Transaction
app.put('/api/transactions/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { date, description, category_id, type, amount } = req.body;
        
        const [result] = await pool.execute(
            'UPDATE transactions SET date = ?, description = ?, category_id = ?, type = ?, amount = ? WHERE id = ? AND user_id = ?',
            [date, description, category_id, type, amount, id, req.user.userId]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Transaction not found' });
        }
        
        res.json({ message: 'Transaction updated successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update transaction' });
    }
});

// Delete Transaction
app.delete('/api/transactions/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        
        const [result] = await pool.execute(
            'DELETE FROM transactions WHERE id = ? AND user_id = ?',
            [id, req.user.userId]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Transaction not found' });
        }
        
        res.json({ message: 'Transaction deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete transaction' });
    }
});

// Get Transaction Summary
app.get('/api/transactions/summary', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.execute(
            'CALL GetUserSummary(?)',
            [req.user.userId]
        );
        
        res.json(rows[0][0]);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch summary' });
    }
});

// Get Categories
app.get('/api/categories', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.execute('SELECT * FROM categories ORDER BY name');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
});

// Export Transactions
app.get('/api/transactions/export', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.execute(
            `SELECT t.date, t.description, c.name as category, t.type, t.amount 
             FROM transactions t 
             LEFT JOIN categories c ON t.category_id = c.id 
             WHERE t.user_id = ? 
             ORDER BY t.date DESC`,
            [req.user.userId]
        );
        
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename=transactions.json');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Failed to export transactions' });
    }
});

// Serve static files
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('Shutting down gracefully...');
    await pool.end();
    process.exit(0);
});
