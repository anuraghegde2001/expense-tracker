
# Expense Tracker Web Application

A comprehensive expense tracking web application built with HTML, CSS, JavaScript, and optional Node.js backend with MySQL database support.

## Features

### Core Features
- ✅ Add income and expense transactions
- ✅ Categorize transactions (Food, Transportation, Entertainment, etc.)
- ✅ Real-time calculation of totals and net balance
- ✅ Responsive design for all devices
- ✅ Input validation and error handling
- ✅ Local storage persistence

### Advanced Features
- ✅ Filter transactions by category
- ✅ Interactive pie chart for expense visualization
- ✅ Edit and update existing transactions
- ✅ Export/Import transaction data (JSON format)
- ✅ User authentication (server version)
- ✅ Advanced database operations

## Installation

### Client-Side Only (Quick Start)
1. Download all files to a folder
2. Open `index.html` in a modern web browser
3. Start tracking your expenses immediately!

### Server Deployment
1. Install Node.js and MySQL
2. Clone or download the project
3. Install dependencies:
npm install

text
4. Create a MySQL database and run the schema:
mysql -u root -p < database_schema.sql

text
5. Configure environment variables:
cp .env.example .env

Edit .env with your database credentials
text
6. Start the server:
npm start

text

## Usage

### Adding Transactions
1. Fill in the transaction form with date, description, category, type, and amount
2. Click "Add Transaction" to save
3. View your updated balance and transaction history

### Filtering and Searching
- Use the category filter dropdown to view specific categories
- Transactions are automatically sorted by date (newest first)

### Data Visualization
- View the pie chart to see your expense distribution by category
- Chart updates automatically when you add, edit, or delete transactions

### Editing Transactions
1. Click the "Edit" button on any transaction
2. Modify the details in the form
3. Click "Update Transaction" to save changes

### Data Management
- **Export**: Click "Export Data" to download your transactions as JSON
- **Import**: Click "Import Data" to upload a previously exported file
- Choose to replace existing data or merge with current transactions

## Technical Details

### Browser Compatibility
- Chrome 58+
- Firefox 55+
- Safari 10+
- Edge 79+

### Database
- **Client-side**: IndexedDB for local storage
- **Server-side**: MySQL with optimized schema and stored procedures

### Security Features
- Input sanitization and validation
- SQL injection prevention
- Password hashing (server version)
- JWT authentication (server version)

### Performance
- Efficient database indexing
- Lazy loading for large datasets
- Optimized DOM manipulation
- Responsive CSS with mobile-first approach

## File Structure
expense-tracker/
├── index.html # Main HTML file
├── styles.css # CSS styling
├── script.js # Main application logic
├── database.js # IndexedDB operations
├── server.js # Express server (optional)
├── database_schema.sql # MySQL schema
├── package.json # Dependencies
└── README.md # Documentation

text

## API Endpoints (Server Version)

### Authentication
- `POST /api/register` - Register new user
- `POST /api/login` - User login

### Transactions
- `GET /api/transactions` - Get all user transactions
- `POST /api/transactions` - Add new transaction
- `PUT /api/transactions/:id` - Update transaction
- `DELETE /api/transactions/:id` - Delete transaction
- `GET /api/transactions/summary` - Get user summary
- `GET /api/transactions/export` - Export transactions

### Categories
- `GET /api/categories` - Get all categories

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support or questions, please open an issue on the project repository.