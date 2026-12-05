import pool from '../database/pool.js';
import bcrypt from 'bcrypt';

// Create a new user.
export async function createUser(name, email, passwordHash) {
    const sql = `
        INSERT INTO users (
            name,
            email,
            password_hash,
            role_id
        )
        VALUES (
            $1,
            $2,
            $3,
            (SELECT role_id FROM roles WHERE role_name = 'user')
        )
        RETURNING user_id, name, email
    `;

    const result = await pool.query(sql, [
        name,
        email,
        passwordHash
    ]);

    return result.rows[0];
}

// Find a user by email.
export async function findUserByEmail(email) {
    const sql = `
        SELECT
            users.user_id,
            users.name,
            users.email,
            users.password_hash,
            roles.role_name
        FROM users
        JOIN roles
            ON users.role_id = roles.role_id
        WHERE users.email = $1
    `;

    const result = await pool.query(sql, [email]);

    return result.rows[0];
}

// Verify the password using bcrypt.
export async function verifyPassword(password, passwordHash) {
    return bcrypt.compare(password, passwordHash);
}

// Authenticate a user.
export async function authenticateUser(email, password) {
    const user = await findUserByEmail(email);

    if (!user) {
        return null;
    }

    const passwordMatch = await verifyPassword(
        password,
        user.password_hash
    );

    if (!passwordMatch) {
        return null;
    }

    // Do not send the password hash to the session.
    const {
        password_hash,
        ...safeUser
    } = user;

    return safeUser;
}

// Get all registered users.
export async function getAllUsers() {
    const sql = `
        SELECT
            users.user_id,
            users.name,
            users.email,
            roles.role_name,
            users.created_at
        FROM users
        JOIN roles
            ON users.role_id = roles.role_id
        ORDER BY users.name
    `;

    const result = await pool.query(sql);

    return result.rows;
}