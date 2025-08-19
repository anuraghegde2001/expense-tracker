// IndexedDB Database Implementation
let db;
const DB_NAME = 'ExpenseTrackerDB';
const DB_VERSION = 1;
const STORE_NAME = 'transactions';

// Initialize Database
async function initializeDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        
        request.onerror = () => {
            reject(new Error('Failed to open database'));
        };
        
        request.onsuccess = (event) => {
            db = event.target.result;
            resolve(db);
        };
        
        request.onupgradeneeded = (event) => {
            db = event.target.result;
            
            // Create object store
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                const objectStore = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
                
                // Create indexes for better querying
                objectStore.createIndex('date', 'date', { unique: false });
                objectStore.createIndex('category', 'category', { unique: false });
                objectStore.createIndex('type', 'type', { unique: false });
                objectStore.createIndex('amount', 'amount', { unique: false });
                
                console.log('Database schema created');
            }
        };
    });
}

// Add Transaction
async function addTransaction(transaction) {
    return new Promise((resolve, reject) => {
        const request = db.transaction([STORE_NAME], 'readwrite')
            .objectStore(STORE_NAME)
            .add(transaction);
        
        request.onsuccess = () => {
            resolve(request.result);
        };
        
        request.onerror = () => {
            reject(new Error('Failed to add transaction'));
        };
    });
}

// Get All Transactions
async function getAllTransactions() {
    return new Promise((resolve, reject) => {
        const request = db.transaction([STORE_NAME], 'readonly')
            .objectStore(STORE_NAME)
            .getAll();
        
        request.onsuccess = () => {
            resolve(request.result);
        };
        
        request.onerror = () => {
            reject(new Error('Failed to get transactions'));
        };
    });
}

// Update Transaction
async function updateTransaction(transaction) {
    return new Promise((resolve, reject) => {
        const request = db.transaction([STORE_NAME], 'readwrite')
            .objectStore(STORE_NAME)
            .put(transaction);
        
        request.onsuccess = () => {
            resolve(request.result);
        };
        
        request.onerror = () => {
            reject(new Error('Failed to update transaction'));
        };
    });
}

// Delete Transaction
async function deleteTransaction(id) {
    return new Promise((resolve, reject) => {
        const request = db.transaction([STORE_NAME], 'readwrite')
            .objectStore(STORE_NAME)
            .delete(id);
        
        request.onsuccess = () => {
            resolve();
        };
        
        request.onerror = () => {
            reject(new Error('Failed to delete transaction'));
        };
    });
}

// Get Transactions by Category
async function getTransactionsByCategory(category) {
    return new Promise((resolve, reject) => {
        const request = db.transaction([STORE_NAME], 'readonly')
            .objectStore(STORE_NAME)
            .index('category')
            .getAll(category);
        
        request.onsuccess = () => {
            resolve(request.result);
        };
        
        request.onerror = () => {
            reject(new Error('Failed to get transactions by category'));
        };
    });
}

// Get Transactions by Type
async function getTransactionsByType(type) {
    return new Promise((resolve, reject) => {
        const request = db.transaction([STORE_NAME], 'readonly')
            .objectStore(STORE_NAME)
            .index('type')
            .getAll(type);
        
        request.onsuccess = () => {
            resolve(request.result);
        };
        
        request.onerror = () => {
            reject(new Error('Failed to get transactions by type'));
        };
    });
}

// Clear All Transactions
async function clearAllTransactions() {
    return new Promise((resolve, reject) => {
        const request = db.transaction([STORE_NAME], 'readwrite')
            .objectStore(STORE_NAME)
            .clear();
        
        request.onsuccess = () => {
            resolve();
        };
        
        request.onerror = () => {
            reject(new Error('Failed to clear transactions'));
        };
    });
}

// Get Transaction Statistics
async function getTransactionStats() {
    try {
        const transactions = await getAllTransactions();
        
        const stats = {
            totalTransactions: transactions.length,
            totalIncome: 0,
            totalExpenses: 0,
            categorySummary: {},
            monthlyData: {}
        };
        
        transactions.forEach(transaction => {
            if (transaction.type === 'income') {
                stats.totalIncome += transaction.amount;
            } else {
                stats.totalExpenses += transaction.amount;
            }
            
            // Category summary
            if (!stats.categorySummary[transaction.category]) {
                stats.categorySummary[transaction.category] = {
                    count: 0,
                    total: 0
                };
            }
            stats.categorySummary[transaction.category].count++;
            stats.categorySummary[transaction.category].total += transaction.amount;
            
            // Monthly data
            const monthKey = transaction.date.substring(0, 7); // YYYY-MM
            if (!stats.monthlyData[monthKey]) {
                stats.monthlyData[monthKey] = {
                    income: 0,
                    expenses: 0
                };
            }
            
            if (transaction.type === 'income') {
                stats.monthlyData[monthKey].income += transaction.amount;
            } else {
                stats.monthlyData[monthKey].expenses += transaction.amount;
            }
        });
        
        stats.netBalance = stats.totalIncome - stats.totalExpenses;
        
        return stats;
    } catch (error) {
        throw new Error('Failed to calculate statistics: ' + error.message);
    }
}

// Export Database to JSON
async function exportDatabase() {
    try {
        const transactions = await getAllTransactions();
        const stats = await getTransactionStats();
        
        return {
            exportDate: new Date().toISOString(),
            version: DB_VERSION,
            transactions: transactions,
            statistics: stats
        };
    } catch (error) {
        throw new Error('Failed to export database: ' + error.message);
    }
}

// Import Database from JSON
async function importDatabase(data, replaceExisting = false) {
    try {
        if (replaceExisting) {
            await clearAllTransactions();
        }
        
        for (const transaction of data.transactions) {
            // Generate new ID to avoid conflicts
            transaction.id = Date.now().toString(36) + Math.random().toString(36).substr(2);
            await addTransaction(transaction);
        }
        
        return data.transactions.length;
    } catch (error) {
        throw new Error('Failed to import database: ' + error.message);
    }
}
