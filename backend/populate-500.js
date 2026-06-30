const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.resolve(__dirname, 'financeguard.sqlite');

console.log('Connecting to database at:', DB_PATH);

const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error opening database:', err);
    process.exit(1);
  }
});

// Run sql query helper
function dbRun(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

function dbGet(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

const merchantsData = [
  { name: 'Amazon', category: 'Shopping', notes: ['Electronics order', 'Household items', 'Ergonomic chair', 'Kindle e-book', 'USB-C hubs', 'Office supplies', 'Weekly items', 'Gift card purchase'], minAmt: 5, maxAmt: 350 },
  { name: 'Uber', category: 'Transport', notes: ['Commute to office', 'Ride home from airport', 'Late night commute', 'Weekend trip', 'Client meeting travel', 'Bad weather ride'], minAmt: 10, maxAmt: 65 },
  { name: 'Netflix', category: 'Entertainment', notes: ['Monthly streaming subscription', 'Family plan renewal'], minAmt: 15.49, maxAmt: 22.99 },
  { name: 'Starbucks', category: 'Dining Out', notes: ['Morning coffee and croissant', 'Afternoon latte', 'Team coffee run', 'Espresso shot', 'Cold brew coffee'], minAmt: 4.50, maxAmt: 18.20 },
  { name: 'Apple', category: 'Entertainment', notes: ['iCloud storage 2TB', 'App Store subscription', 'Apple Music renewal', 'Apple TV+ sub', 'Podcast premium app'], minAmt: 0.99, maxAmt: 14.99 },
  { name: 'Google', category: 'Utilities', notes: ['Google One cloud storage', 'YouTube Premium family', 'Google Workspace basic domain', 'Google domains renew'], minAmt: 1.99, maxAmt: 19.99 },
  { name: 'Electricity', category: 'Utilities', notes: ['Monthly power utility bill', 'Winter heating surcharge', 'Clean energy power grid'], minAmt: 65, maxAmt: 185 },
  { name: 'Rent', category: 'Rent', notes: ['Monthly apartment rental transfer'], minAmt: 1500, maxAmt: 1800 },
  { name: 'Salary', category: 'Salary', notes: ['Bi-weekly corporate payroll direct deposit'], minAmt: 4500, maxAmt: 5500 },
  { name: 'Restaurants', category: 'Dining Out', notes: ['Dinner with family', 'Sushi night out', 'Midweek lunch special', 'Local bistro brunch', 'Takeaway dinner service'], minAmt: 18, maxAmt: 220 },
  { name: 'Fuel', category: 'Transport', notes: ['Shell petrol fuel station', 'Chevron gas refill', 'Weekly car fuel fill'], minAmt: 35, maxAmt: 70 },
  { name: 'Medical', category: 'Medical', notes: ['Pharmacy prescription refill', 'Dentist consultation copay', 'General practitioner checkup', 'Eye clinic exam', 'Physical therapy session'], minAmt: 15, maxAmt: 250 },
  { name: 'Kroger', category: 'Groceries', notes: ['Weekly grocery run', 'Snacks and beverages', 'Organic vegetables', 'Pantry restocking', 'Dairy and baking supplies'], minAmt: 30, maxAmt: 180 },
  { name: 'Whole Foods', category: 'Groceries', notes: ['Fresh produce', 'Organic meats', 'Bakery items', 'Deli lunch hot bar', 'Artisanal cheese platter'], minAmt: 40, maxAmt: 245 },
  { name: 'Miscellaneous', category: 'Miscellaneous', notes: ['Pocket cash refill', 'Newspaper stand', 'Vending machine item', 'Dry cleaning service', 'Key duplication fee'], minAmt: 5, maxAmt: 50 }
];

const paymentMethods = ['Credit Card', 'Debit Card', 'Bank Transfer', 'Apple Pay', 'Cash'];

// Generate dates between Nov 1, 2025 and June 29, 2026
function getRandomDate() {
  const start = new Date('2025-11-01').getTime();
  const end = new Date('2026-06-29').getTime();
  const randomTime = start + Math.random() * (end - start);
  const d = new Date(randomTime);
  return d.toISOString().split('T')[0];
}

async function populate() {
  try {
    // 1. Ensure schema updates
    console.log('Migrating schema...');
    await dbRun(`
      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        description TEXT NOT NULL,
        merchant TEXT,
        category TEXT NOT NULL,
        amount REAL NOT NULL,
        type TEXT CHECK(type IN ('income', 'expense')) NOT NULL,
        status TEXT CHECK(status IN ('pending', 'categorized')) NOT NULL,
        payment_method TEXT,
        notes TEXT
      )
    `);

    // Add columns if they don't exist
    const addCol = async (col) => {
      try {
        await dbRun(`ALTER TABLE transactions ADD COLUMN ${col} TEXT`);
        console.log(`Column ${col} added.`);
      } catch (e) {
        // column already exists, ignore
      }
    };
    await addCol('merchant');
    await addCol('payment_method');
    await addCol('notes');

    // 2. Clear old transactions to start fresh with 500 clean entries
    console.log('Clearing old transactions...');
    await dbRun('DELETE FROM transactions');

    console.log('Generating 500 sample transactions...');

    const transactions = [];

    // Ensure we have regular salary deposits (bi-weekly)
    // Starting Nov 1, 2025 to June 29, 2026.
    let currentDate = new Date('2025-11-01');
    const endDate = new Date('2026-06-29');
    
    // Add Salary bi-weekly and Rent monthly
    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().split('T')[0];
      
      // Salary (every 14 days)
      transactions.push({
        date: dateStr,
        merchant: 'Salary',
        description: 'TechCorp Salary Payment',
        category: 'Salary',
        amount: 4850.00 + Math.random() * 300,
        type: 'income',
        status: 'categorized',
        payment_method: 'Bank Transfer',
        notes: 'Bi-weekly payroll direct deposit'
      });

      currentDate.setDate(currentDate.getDate() + 14);
    }

    // Reset and do monthly Rent & Electricity
    currentDate = new Date('2025-11-01');
    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().split('T')[0];

      // Rent (1st of month)
      transactions.push({
        date: dateStr,
        merchant: 'Rent',
        description: 'Monthly Apartment Rent',
        category: 'Rent',
        amount: 1650.00,
        type: 'expense',
        status: 'categorized',
        payment_method: 'Bank Transfer',
        notes: 'Monthly rental fee'
      });

      // Electricity (5th of month)
      const electDate = new Date(currentDate);
      electDate.setDate(5);
      if (electDate <= endDate) {
        transactions.push({
          date: electDate.toISOString().split('T')[0],
          merchant: 'Electricity',
          description: 'Metropolitan Utilities',
          category: 'Utilities',
          amount: 85.50 + Math.random() * 90,
          type: 'expense',
          status: 'categorized',
          payment_method: 'Bank Transfer',
          notes: 'Monthly electricity bill'
        });
      }

      currentDate.setMonth(currentDate.getMonth() + 1);
    }

    // Now populate the rest with random expenses until we hit 500
    const targetCount = 500;
    while (transactions.length < targetCount) {
      // Pick a random merchant that is not Salary or Rent or Electricity (to simulate daily expenses)
      const dailyMerchants = merchantsData.filter(m => m.name !== 'Salary' && m.name !== 'Rent' && m.name !== 'Electricity');
      const merchantObj = dailyMerchants[Math.floor(Math.random() * dailyMerchants.length)];

      const amount = Number((merchantObj.minAmt + Math.random() * (merchantObj.maxAmt - merchantObj.minAmt)).toFixed(2));
      const payMethod = paymentMethods[Math.floor(Math.random() * paymentMethods.length)];
      const note = merchantObj.notes[Math.floor(Math.random() * merchantObj.notes.length)];
      const dateStr = getRandomDate();

      // Ensure some transactions in late June are marked pending uncategorized for AI demo
      const isLateJune = dateStr.startsWith('2026-06-2');
      const shouldBePending = isLateJune && Math.random() > 0.65;

      transactions.push({
        date: dateStr,
        merchant: merchantObj.name,
        description: `${merchantObj.name} Store Purchase`,
        category: shouldBePending ? 'Uncategorized' : merchantObj.category,
        amount: amount,
        type: 'expense',
        status: shouldBePending ? 'pending' : 'categorized',
        payment_method: payMethod,
        notes: note
      });
    }

    // Sort by date descending
    transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Insert all into DB using a transaction
    console.log(`Inserting ${transactions.length} transactions into database...`);
    
    await dbRun('BEGIN TRANSACTION');
    
    const stmt = db.prepare(`
      INSERT INTO transactions (date, description, merchant, category, amount, type, status, payment_method, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const t of transactions) {
      await new Promise((resolve, reject) => {
        stmt.run(t.date, t.description, t.merchant, t.category, t.amount, t.type, t.status, t.payment_method, t.notes, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    }
    
    stmt.finalize();
    await dbRun('COMMIT');
    console.log('Transaction committed successfully.');

    // 3. Update budgets spent amounts
    console.log('Updating budget Spent values...');
    const categories = ['Groceries', 'Dining Out', 'Entertainment', 'Transport', 'Utilities', 'Shopping', 'Miscellaneous'];
    for (const c of categories) {
      const sumRes = await dbGet("SELECT SUM(amount) as total FROM transactions WHERE category = ? AND type = 'expense'", [c]);
      const totalSpent = sumRes ? sumRes.total || 0 : 0;
      await dbRun('UPDATE budgets SET spent_amount = ? WHERE category = ?', [totalSpent, c]);
      console.log(`Budget for ${c}: $${totalSpent.toFixed(2)} spent.`);
    }

    // 4. Log audit
    await dbRun(
      'INSERT INTO audit_logs (timestamp, action, details, reasoning) VALUES (?, ?, ?, ?)',
      [new Date().toISOString(), 'POPULATE_DATABASE', 'Populated SQLite database with 500 realistic records.', 'User requested seeding of 500 standard transactions.']
    );

    console.log('Database successfully populated with 500 transactions!');
  } catch (err) {
    console.error('Error populating database:', err);
  } finally {
    db.close();
  }
}

populate();
