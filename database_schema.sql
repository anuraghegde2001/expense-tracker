-- Expense Tracker Database Schema
CREATE DATABASE IF NOT EXISTS expense_tracker;
USE expense_tracker;

-- Users Table
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Categories Table
CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    type ENUM('income', 'expense', 'both') DEFAULT 'both',
    color VARCHAR(7) DEFAULT '#000000',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Transactions Table
CREATE TABLE transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    date DATE NOT NULL,
    description VARCHAR(255) NOT NULL,
    category_id INT NOT NULL,
    type ENUM('income', 'expense') NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
);

-- Insert Default Categories
INSERT INTO categories (name, type, color) VALUES
('Food', 'expense', '#FF6B6B'),
('Transportation', 'expense', '#4ECDC4'),
('Entertainment', 'expense', '#45B7D1'),
('Utilities', 'expense', '#F9CA24'),
('Healthcare', 'expense', '#6C5CE7'),
('Shopping', 'expense', '#A0E7E5'),
('Salary', 'income', '#26DE81'),
('Freelance', 'income', '#FD79A8'),
('Investment', 'income', '#FDCB6E'),
('Other', 'both', '#74B9FF');

-- Indexes for Performance
CREATE INDEX idx_transactions_user_date ON transactions(user_id, date);
CREATE INDEX idx_transactions_category ON transactions(category_id);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_amount ON transactions(amount);

-- Stored Procedures

-- Get User Summary
DELIMITER //
CREATE PROCEDURE GetUserSummary(IN userId INT)
BEGIN
    SELECT 
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expenses,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END), 0) as net_balance,
        COUNT(*) as total_transactions,
        COUNT(DISTINCT category_id) as categories_used
    FROM transactions 
    WHERE user_id = userId;
END //
DELIMITER ;

-- Get Monthly Summary
DELIMITER //
CREATE PROCEDURE GetMonthlySummary(IN userId INT, IN year INT, IN month INT)
BEGIN
    SELECT 
        DATE(date) as transaction_date,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as daily_income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as daily_expenses
    FROM transactions 
    WHERE user_id = userId 
        AND YEAR(date) = year 
        AND MONTH(date) = month
    GROUP BY DATE(date)
    ORDER BY date;
END //
DELIMITER ;

-- Get Category Summary
DELIMITER //
CREATE PROCEDURE GetCategorySummary(IN userId INT)
BEGIN
    SELECT 
        c.name as category_name,
        c.color as category_color,
        t.type,
        COUNT(*) as transaction_count,
        SUM(t.amount) as total_amount,
        AVG(t.amount) as average_amount
    FROM transactions t
    JOIN categories c ON t.category_id = c.id
    WHERE t.user_id = userId
    GROUP BY c.id, c.name, c.color, t.type
    ORDER BY total_amount DESC;
END //
DELIMITER ;

-- Functions

-- Calculate User Balance
DELIMITER //
CREATE FUNCTION GetUserBalance(userId INT) RETURNS DECIMAL(10,2)
READS SQL DATA
DETERMINISTIC
BEGIN
    DECLARE balance DECIMAL(10,2) DEFAULT 0;
    
    SELECT COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END), 0)
    INTO balance
    FROM transactions 
    WHERE user_id = userId;
    
    RETURN balance;
END //
DELIMITER ;

-- Get Transaction Count by Category
DELIMITER //
CREATE FUNCTION GetCategoryTransactionCount(userId INT, categoryId INT) RETURNS INT
READS SQL DATA
DETERMINISTIC
BEGIN
    DECLARE count INT DEFAULT 0;
    
    SELECT COUNT(*)
    INTO count
    FROM transactions 
    WHERE user_id = userId AND category_id = categoryId;
    
    RETURN count;
END //
DELIMITER ;

-- Views for Common Queries

-- Recent Transactions View
CREATE VIEW recent_transactions AS
SELECT 
    t.id,
    u.username,
    t.date,
    t.description,
    c.name as category,
    t.type,
    t.amount,
    t.created_at
FROM transactions t
JOIN users u ON t.user_id = u.id
JOIN categories c ON t.category_id = c.id
ORDER BY t.created_at DESC
LIMIT 100;

-- Monthly Summary View
CREATE VIEW monthly_summary AS
SELECT 
    u.username,
    YEAR(t.date) as year,
    MONTH(t.date) as month,
    MONTHNAME(t.date) as month_name,
    SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END) as total_income,
    SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END) as total_expenses,
    SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE -t.amount END) as net_amount
FROM transactions t
JOIN users u ON t.user_id = u.id
GROUP BY u.id, YEAR(t.date), MONTH(t.date)
ORDER BY year DESC, month DESC;

-- Triggers

-- Update user statistics after transaction insert
DELIMITER //
CREATE TRIGGER after_transaction_insert
AFTER INSERT ON transactions
FOR EACH ROW
BEGIN
    -- Log the transaction for audit purposes
    INSERT INTO transaction_log (user_id, action, transaction_id, created_at)
    VALUES (NEW.user_id, 'INSERT', NEW.id, NOW());
END //
DELIMITER ;

-- Create audit log table
CREATE TABLE transaction_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    action ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
    transaction_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Sample Data for Testing
INSERT INTO users (username, email, password_hash) VALUES
('demo_user', 'demo@example.com', '$2b$10$example_hash_here');

-- Sample transactions (replace user_id with actual user ID)
INSERT INTO transactions (user_id, date, description, category_id, type, amount) VALUES
(1, '2024-01-15', 'Grocery Shopping', 1, 'expense', 75.50),
(1, '2024-01-15', 'Monthly Salary', 7, 'income', 3000.00),
(1, '2024-01-16', 'Gas Station', 2, 'expense', 45.00),
(1, '2024-01-17', 'Movie Night', 3, 'expense', 25.00),
(1, '2024-01-18', 'Freelance Work', 8, 'income', 500.00);
