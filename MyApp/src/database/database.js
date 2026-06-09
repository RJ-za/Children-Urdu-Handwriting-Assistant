import SQLite from 'react-native-sqlite-storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Enable promise for async operations
SQLite.enablePromise(true);

// Open database connection
const openDatabase = () => {
  return SQLite.openDatabase(
    {
      name: 'FamilyAppDB.db',
      location: 'default',
    },
    () => {
      console.log('Database opened successfully');
    },
    error => {
      console.error('Error opening database:', error);
    }
  );
};

// Initialize database tables
export const initializeDatabase = async () => {
  try {
    const db = await openDatabase();
    
    // IMPORTANT: REMOVED THE DROP TABLE STATEMENTS - They were deleting your data!
    
    // Create users table with date_of_birth (IF NOT EXISTS ensures we don't overwrite)
    await db.executeSql(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        date_of_birth TEXT NOT NULL,
        profile_image TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_login DATETIME
      )
    `);

    // Create children table with date_of_birth
    await db.executeSql(`
      CREATE TABLE IF NOT EXISTS children (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        date_of_birth TEXT NOT NULL,
        profile_image TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `);

    // Create progress table to track mistakes and practice
    await db.executeSql(`
      CREATE TABLE IF NOT EXISTS progress (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        child_id INTEGER,
        letter TEXT,
        word TEXT,
        accuracy INTEGER,
        mistakes INTEGER,
        practice_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        FOREIGN KEY (child_id) REFERENCES children (id) ON DELETE CASCADE
      )
    `);

    console.log('Database tables initialized successfully');
    
    // Optional: Verify tables were created
    const tables = await db.executeSql(
      `SELECT name FROM sqlite_master WHERE type='table'`
    );
    console.log('Existing tables:', tables[0].rows.length);
    
    return db;
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
};

// User registration with date_of_birth
export const addUser = async (userData) => {
  try {
    const db = await openDatabase();
    const { fullName, email, password, dateOfBirth, profileImage } = userData;
    
    console.log('Attempting to add user:', { email, fullName, dateOfBirth });
    
    const result = await db.executeSql(
      `INSERT INTO users (full_name, email, password, date_of_birth, profile_image) VALUES (?, ?, ?, ?, ?)`,
      [fullName, email, password, dateOfBirth, profileImage || null]
    );
    
    console.log('✅ User added successfully with ID:', result[0].insertId);
    return result[0].insertId;
  } catch (error) {
    console.error('❌ Error adding user:', error);
    throw error;
  }
};

// User authentication (checks plain password)
export const authenticateUser = async (email, password) => {
  try {
    const db = await openDatabase();
    
    console.log('🔍 Checking login for:', email);
    
    const result = await db.executeSql(
      `SELECT * FROM users WHERE email = ? AND password = ?`,
      [email, password]
    );
    
    console.log('📊 Query result rows:', result[0].rows.length);
    
    if (result[0].rows.length > 0) {
      const user = result[0].rows.item(0);
      console.log('✅ User found:', user.email);
      
      // Update last login time
      await db.executeSql(
        `UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?`,
        [user.id]
      );
      
      return user;
    }
    
    console.log('❌ No user found with these credentials');
    return null;
  } catch (error) {
    console.error('❌ Error authenticating user:', error);
    throw error;
  }
};

// Check if email already exists
export const checkEmailExists = async (email) => {
  try {
    const db = await openDatabase();
    const result = await db.executeSql(
      `SELECT COUNT(*) as count FROM users WHERE email = ?`,
      [email]
    );
    
    const exists = result[0].rows.item(0).count > 0;
    console.log('Email exists check:', email, exists);
    return exists;
  } catch (error) {
    console.error('Error checking email:', error);
    throw error;
  }
};

// Get user by email
export const getUserByEmail = async (email) => {
  try {
    const db = await openDatabase();
    const result = await db.executeSql(
      `SELECT * FROM users WHERE email = ?`,
      [email]
    );
    
    return result[0].rows.length > 0 ? result[0].rows.item(0) : null;
  } catch (error) {
    console.error('Error getting user:', error);
    throw error;
  }
};

// Get user by ID with all details
export const getUserById = async (userId) => {
  try {
    const db = await openDatabase();
    const result = await db.executeSql(
      `SELECT * FROM users WHERE id = ?`,
      [userId]
    );
    
    return result[0].rows.length > 0 ? result[0].rows.item(0) : null;
  } catch (error) {
    console.error('Error getting user:', error);
    throw error;
  }
};

// Update user profile
export const updateUserProfile = async (userId, userData) => {
  try {
    const db = await openDatabase();
    const { fullName, email, dateOfBirth, profileImage } = userData;
    
    await db.executeSql(
      `UPDATE users SET full_name = ?, email = ?, date_of_birth = ?, profile_image = ? WHERE id = ?`,
      [fullName, email, dateOfBirth, profileImage || null, userId]
    );
    
    console.log('User updated:', userId);
    return true;
  } catch (error) {
    console.error('Error updating user:', error);
    throw error;
  }
};

// Session management
export const storeUserSession = async (user) => {
  try {
    const sessionData = {
      userId: user.id,
      email: user.email,
      fullName: user.full_name,
      timestamp: new Date().toISOString(),
    };
    
    await AsyncStorage.setItem('userSession', JSON.stringify(sessionData));
    console.log('User session stored for:', user.email);
  } catch (error) {
    console.error('Error storing session:', error);
    throw error;
  }
};

export const getUserSession = async () => {
  try {
    const session = await AsyncStorage.getItem('userSession');
    if (session) {
      return JSON.parse(session);
    }
    return null;
  } catch (error) {
    console.error('Error getting session:', error);
    return null;
  }
};

export const clearUserSession = async () => {
  try {
    await AsyncStorage.removeItem('userSession');
    console.log('User session cleared');
  } catch (error) {
    console.error('Error clearing session:', error);
    throw error;
  }
};

export const isUserLoggedIn = async () => {
  try {
    const session = await getUserSession();
    if (!session) return false;
    
    // Check if session is expired (7 days)
    const sessionTime = new Date(session.timestamp);
    const currentTime = new Date();
    const diffDays = (currentTime - sessionTime) / (1000 * 60 * 60 * 24);
    
    return diffDays < 7;
  } catch (error) {
    console.error('Error checking login status:', error);
    return false;
  }
};

// Debug: Get all users (for testing)
export const getAllUsers = async () => {
  try {
    const db = await openDatabase();
    const result = await db.executeSql(`SELECT * FROM users`);
    
    const users = [];
    for (let i = 0; i < result[0].rows.length; i++) {
      users.push(result[0].rows.item(i));
    }
    
    console.log('📊 All users in database:', users.length);
    return users;
  } catch (error) {
    console.error('Error getting users:', error);
    return [];
  }
};

// Child operations
export const addChild = async (childData) => {
  try {
    const db = await openDatabase();
    const { userId, name, dateOfBirth, profileImage } = childData;
    
    const result = await db.executeSql(
      `INSERT INTO children (user_id, name, date_of_birth, profile_image) VALUES (?, ?, ?, ?)`,
      [userId, name, dateOfBirth, profileImage || null]
    );
    
    console.log('Child added with ID:', result[0].insertId);
    return result[0].insertId;
  } catch (error) {
    console.error('Error adding child:', error);
    throw error;
  }
};

export const getChildrenByUserId = async (userId) => {
  try {
    const db = await openDatabase();
    const result = await db.executeSql(
      `SELECT * FROM children WHERE user_id = ? ORDER BY created_at DESC`,
      [userId]
    );
    
    const children = [];
    for (let i = 0; i < result[0].rows.length; i++) {
      children.push(result[0].rows.item(i));
    }
    
    return children;
  } catch (error) {
    console.error('Error getting children:', error);
    throw error;
  }
};

export const deleteChild = async (childId) => {
  try {
    const db = await openDatabase();
    const result = await db.executeSql(
      `DELETE FROM children WHERE id = ?`,
      [childId]
    );
    
    return result[0].rowsAffected > 0;
  } catch (error) {
    console.error('Error deleting child:', error);
    throw error;
  }
};

export const updateChildProfile = async (childId, childData) => {
  try {
    const db = await openDatabase();
    const { name, dateOfBirth, profileImage } = childData;
    
    const result = await db.executeSql(
      `UPDATE children SET name = ?, date_of_birth = ?, profile_image = ? WHERE id = ?`,
      [name, dateOfBirth, profileImage || null, childId]
    );
    
    console.log('Child updated:', childId);
    return result[0].rowsAffected > 0;
  } catch (error) {
    console.error('Error updating child:', error);
    throw error;
  }
};

// Progress tracking
export const saveProgress = async (progressData) => {
  try {
    const db = await openDatabase();
    const { userId, childId, letter, word, accuracy, mistakes } = progressData;
    
    const result = await db.executeSql(
      `INSERT INTO progress (user_id, child_id, letter, word, accuracy, mistakes) VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, childId || null, letter || null, word || null, accuracy, mistakes]
    );
    
    return result[0].insertId;
  } catch (error) {
    console.error('Error saving progress:', error);
    throw error;
  }
};

export const getProgress = async (userId, childId = null) => {
  try {
    const db = await openDatabase();
    let query = `SELECT * FROM progress WHERE user_id = ?`;
    const params = [userId];
    
    if (childId) {
      query += ` AND child_id = ?`;
      params.push(childId);
    }
    
    query += ` ORDER BY practice_date DESC LIMIT 50`;
    
    const result = await db.executeSql(query, params);
    
    const progress = [];
    for (let i = 0; i < result[0].rows.length; i++) {
      progress.push(result[0].rows.item(i));
    }
    
    return progress;
  } catch (error) {
    console.error('Error getting progress:', error);
    throw error;
  }
};

export const getMistakesSummary = async (userId, childId = null) => {
  try {
    const db = await openDatabase();
    let query = `
      SELECT 
        COUNT(*) as total_practices,
        SUM(mistakes) as total_mistakes,
        AVG(accuracy) as avg_accuracy,
        letter,
        word
      FROM progress 
      WHERE user_id = ?
    `;
    const params = [userId];
    
    if (childId) {
      query += ` AND child_id = ?`;
      params.push(childId);
    }
    
    query += ` GROUP BY letter, word ORDER BY total_mistakes DESC`;
    
    const result = await db.executeSql(query, params);
    
    const summary = [];
    for (let i = 0; i < result[0].rows.length; i++) {
      summary.push(result[0].rows.item(i));
    }
    
    return summary;
  } catch (error) {
    console.error('Error getting mistakes summary:', error);
    throw error;
  }
};

export default openDatabase;