// Application State
let transactions = [];
let editingTransactionId = null;
let expenseChart = null;

// DOM Elements
const form = document.getElementById('transactionForm');
const transactionsList = document.getElementById('transactionsList');
const totalIncomeEl = document.getElementById('totalIncome');
const totalExpensesEl = document.getElementById('totalExpenses');
const netBalanceEl = document.getElementById('netBalance');
const categoryFilter = document.getElementById('categoryFilter');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');
const submitBtn = document.getElementById('submitBtn');
const cancelEditBtn = document.getElementById('cancelEdit');
const errorModal = document.getElementById('errorModal');
const errorMessage = document.getElementById('errorMessage');

// Initialize Application
document.addEventListener('DOMContentLoaded', async function() {
    await initializeDatabase();
    await loadTransactions();
    setupEventListeners();
    updateSummary();
    updateChart();
    
    // Set default date to today
    document.getElementById('date').value = new Date().toISOString().split('T')[0];
});

// Event Listeners
function setupEventListeners() {
    form.addEventListener('submit', handleFormSubmit);
    categoryFilter.addEventListener('change', handleCategoryFilter);
    exportBtn.addEventListener('click', exportTransactions);
    importBtn.addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', importTransactions);
    cancelEditBtn.addEventListener('click', cancelEdit);
    
    // Modal close functionality
    document.querySelector('.close').addEventListener('click', closeModal);
    window.addEventListener('click', function(event) {
        if (event.target === errorModal) {
            closeModal();
        }
    });
}

// Form Submission Handler
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(form);
    const transaction = {
        id: editingTransactionId || generateId(),
        date: formData.get('date'),
        description: formData.get('description').trim(),
        category: formData.get('category'),
        type: formData.get('type'),
        amount: parseFloat(formData.get('amount'))
    };
    
    // Validation
    if (!validateTransaction(transaction)) {
        return;
    }
    
    try {
        if (editingTransactionId) {
            await updateTransaction(transaction);
            showMessage('Transaction updated successfully!', 'success');
        } else {
            await addTransaction(transaction);
            showMessage('Transaction added successfully!', 'success');
        }
        
        await loadTransactions();
        updateSummary();
        updateChart();
        resetForm();
    } catch (error) {
        showError('Failed to save transaction: ' + error.message);
    }
}

// Transaction Validation
function validateTransaction(transaction) {
    const errors = [];
    
    if (!transaction.date) {
        errors.push('Date is required');
    }
    
    if (!transaction.description) {
        errors.push('Description is required');
    }
    
    if (!transaction.category) {
        errors.push('Category is required');
    }
    
    if (!transaction.type) {
        errors.push('Type is required');
    }
    
    if (!transaction.amount || transaction.amount <= 0) {
        errors.push('Amount must be greater than 0');
    }
    
    if (transaction.description.length > 100) {
        errors.push('Description must be less than 100 characters');
    }
    
    if (errors.length > 0) {
        showError(errors.join('\n'));
        return false;
    }
    
    return true;
}

// Load and Display Transactions
async function loadTransactions() {
    try {
        transactions = await getAllTransactions();
        displayTransactions();
    } catch (error) {
        showError('Failed to load transactions: ' + error.message);
    }
}

// Display Transactions in UI
function displayTransactions(filteredTransactions = null) {
    const transactionsToShow = filteredTransactions || transactions;
    
    if (transactionsToShow.length === 0) {
        transactionsList.innerHTML = '<p class="no-transactions">No transactions found.</p>';
        return;
    }
    
    const transactionsHTML = transactionsToShow
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .map(transaction => createTransactionHTML(transaction))
        .join('');
    
    transactionsList.innerHTML = transactionsHTML;
    
    // Add event listeners to action buttons
    transactionsToShow.forEach(transaction => {
        const editBtn = document.getElementById(`edit-${transaction.id}`);
        const deleteBtn = document.getElementById(`delete-${transaction.id}`);
        
        if (editBtn) {
            editBtn.addEventListener('click', () => editTransaction(transaction.id));
        }
        
        if (deleteBtn) {
            deleteBtn.addEventListener('click', () => deleteTransactionHandler(transaction.id));
        }
    });
}

// Create Transaction HTML
function createTransactionHTML(transaction) {
    const formattedDate = new Date(transaction.date).toLocaleDateString();
    const formattedAmount = transaction.amount.toFixed(2);
    const categoryClass = `category-${transaction.category.toLowerCase()}`;
    
    return `
        <div class="transaction-item">
            <div class="transaction-date">${formattedDate}</div>
            <div class="transaction-details">
                <div class="transaction-description">${transaction.description}</div>
                <span class="transaction-category ${categoryClass}">${transaction.category}</span>
            </div>
            <div class="transaction-amount ${transaction.type}">
                ${transaction.type === 'income' ? '+' : '-'}$${formattedAmount}
            </div>
            <div class="transaction-actions">
                <button class="edit-btn" id="edit-${transaction.id}">Edit</button>
                <button class="delete-btn" id="delete-${transaction.id}">Delete</button>
            </div>
        </div>
    `;
}

// Edit Transaction
function editTransaction(id) {
    const transaction = transactions.find(t => t.id === id);
    if (!transaction) return;
    
    editingTransactionId = id;
    
    // Populate form with transaction data
    document.getElementById('date').value = transaction.date;
    document.getElementById('description').value = transaction.description;
    document.getElementById('category').value = transaction.category;
    document.getElementById('type').value = transaction.type;
    document.getElementById('amount').value = transaction.amount;
    
    // Update UI for edit mode
    submitBtn.textContent = 'Update Transaction';
    cancelEditBtn.style.display = 'inline-block';
    
    // Scroll to form
    document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
}

// Cancel Edit
function cancelEdit() {
    resetForm();
}

// Delete Transaction Handler
async function deleteTransactionHandler(id) {
    if (confirm('Are you sure you want to delete this transaction?')) {
        try {
            await deleteTransaction(id);
            await loadTransactions();
            updateSummary();
            updateChart();
            showMessage('Transaction deleted successfully!', 'success');
        } catch (error) {
            showError('Failed to delete transaction: ' + error.message);
        }
    }
}

// Reset Form
function resetForm() {
    form.reset();
    editingTransactionId = null;
    submitBtn.textContent = 'Add Transaction';
    cancelEditBtn.style.display = 'none';
    document.getElementById('date').value = new Date().toISOString().split('T')[0];
}

// Update Summary
function updateSummary() {
    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const expenses = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const netBalance = income - expenses;
    
    totalIncomeEl.textContent = `$${income.toFixed(2)}`;
    totalExpensesEl.textContent = `$${expenses.toFixed(2)}`;
    netBalanceEl.textContent = `$${netBalance.toFixed(2)}`;
    
    // Update net balance color
    netBalanceEl.style.color = netBalance >= 0 ? 'var(--success-color)' : 'var(--danger-color)';
}

// Category Filter Handler
function handleCategoryFilter() {
    const selectedCategory = categoryFilter.value;
    
    if (selectedCategory === '') {
        displayTransactions();
    } else {
        const filteredTransactions = transactions.filter(t => t.category === selectedCategory);
        displayTransactions(filteredTransactions);
    }
}

// Update Chart
function updateChart() {
    const ctx = document.getElementById('expenseChart').getContext('2d');
    
    // Calculate expense data by category
    const expensesByCategory = {};
    transactions
        .filter(t => t.type === 'expense')
        .forEach(t => {
            expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
        });
    
    const categories = Object.keys(expensesByCategory);
    const amounts = Object.values(expensesByCategory);
    
    // Destroy existing chart
    if (expenseChart) {
        expenseChart.destroy();
    }
    
    if (categories.length === 0) {
        // Show message when no expense data
        const chartContainer = document.querySelector('.chart-container');
        chartContainer.innerHTML = '<p class="no-transactions">No expense data to display</p>';
        return;
    }
    
    // Create new chart
    expenseChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: categories,
            datasets: [{
                data: amounts,
                backgroundColor: [
                    '#FF6B6B', '#4ECDC4', '#45B7D1', '#F9CA24', '#6C5CE7',
                    '#A0E7E5', '#26DE81', '#FD79A8', '#FDCB6E', '#74B9FF'
                ],
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((value / total) * 100).toFixed(1);
                            return `${label}: $${value.toFixed(2)} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

// Export Transactions
function exportTransactions() {
    try {
        const dataStr = JSON.stringify(transactions, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `expense-tracker-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        URL.revokeObjectURL(url);
        showMessage('Data exported successfully!', 'success');
    } catch (error) {
        showError('Failed to export data: ' + error.message);
    }
}

// Import Transactions
async function importTransactions(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    try {
        const text = await file.text();
        const importedTransactions = JSON.parse(text);
        
        // Validate imported data
        if (!Array.isArray(importedTransactions)) {
            throw new Error('Invalid file format');
        }
        
        // Validate each transaction
        for (const transaction of importedTransactions) {
            if (!validateImportedTransaction(transaction)) {
                throw new Error('Invalid transaction data in file');
            }
        }
        
        const shouldReplace = confirm(
            `Import ${importedTransactions.length} transactions?\n\n` +
            'Click OK to replace existing data, or Cancel to merge with existing data.'
        );
        
        if (shouldReplace) {
            // Clear existing transactions
            await clearAllTransactions();
        }
        
        // Add imported transactions
        for (const transaction of importedTransactions) {
            transaction.id = generateId(); // Generate new IDs
            await addTransaction(transaction);
        }
        
        await loadTransactions();
        updateSummary();
        updateChart();
        
        showMessage(`Successfully imported ${importedTransactions.length} transactions!`, 'success');
    } catch (error) {
        showError('Failed to import data: ' + error.message);
    }
    
    // Reset file input
    event.target.value = '';
}

// Validate Imported Transaction
function validateImportedTransaction(transaction) {
    return (
        transaction &&
        typeof transaction.date === 'string' &&
        typeof transaction.description === 'string' &&
        typeof transaction.category === 'string' &&
        typeof transaction.type === 'string' &&
        typeof transaction.amount === 'number' &&
        transaction.amount > 0 &&
        ['income', 'expense'].includes(transaction.type)
    );
}

// Utility Functions
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function showMessage(message, type) {
    // Remove existing messages
    const existingMessages = document.querySelectorAll('.message');
    existingMessages.forEach(msg => msg.remove());
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    
    document.querySelector('.container').insertBefore(messageDiv, document.querySelector('.summary-section'));
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        messageDiv.remove();
    }, 3000);
}

function showError(message) {
    errorMessage.textContent = message;
    errorModal.style.display = 'block';
}

function closeModal() {
    errorModal.style.display = 'none';
}

// Service Worker Registration (Optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.register('/sw.js')
            .then(function(registration) {
                console.log('ServiceWorker registration successful');
            })
            .catch(function(err) {
                console.log('ServiceWorker registration failed');
            });
    });
}
