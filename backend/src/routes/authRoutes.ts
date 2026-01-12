import express from 'express';
import bcrypt from 'bcrypt';
import { generateNonce, verifySignature, createOrUpdateUser, generateToken } from '../services/authService';
import { prisma } from '../config/database';

const router = express.Router();

/**
 * GET /api/auth/nonce
 * Generate a nonce for SIWE message signing
 */
router.get('/nonce', (req, res) => {
    const nonce = generateNonce();
    res.json({ nonce });
});

/**
 * POST /api/auth/wallet/login
 * Verify wallet signature and create/login user  
 * Body: { message: string, signature: string }
 */
router.post('/wallet/login', async (req, res) => {
    try {
        const { message, signature } = req.body;

        if (!message || !signature) {
            return res.status(400).json({ error: 'Message and signature required' });
        }

        // Verify the signature
        const { address, valid } = await verifySignature(message, signature);

        if (!valid) {
            return res.status(401).json({ error: 'Invalid signature' });
        }

        // Create or update user
        const user = await createOrUpdateUser(address);

        if (!user.walletAddress) {
            return res.status(500).json({ error: 'Failed to create user' });
        }

        // Generate JWT token
        const token = generateToken(user.id, user.walletAddress);

        res.json({
            token,
            user: {
                id: user.id,
                walletAddress: user.walletAddress,
                email: user.email
            }
        });
    } catch (error) {
        console.error('Wallet login error:', error);
        res.status(500).json({ error: 'Authentication failed' });
    }
});

/**
 * POST /api/auth/register
 * Register with email and password
 * Body: { email: string, password: string, name?: string }
 */
router.post('/register', async (req, res) => {
    try {
        const { email, password, name } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password required' });
        }

        // Check if user exists
        const existingUser = await prisma.user.findUnique({
            where: { email }
        });

        if (existingUser) {
            return res.status(409).json({ error: 'Email already registered' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const user = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                name
            }
        });

        // Generate token
        const token = generateToken(user.id, user.email || '');

        res.status(201).json({
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name
            }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

/**
 * POST /api/auth/login
 * Login with email and password
 * Body: { email: string, password: string }
 */
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password required' });
        }

        // Find user
        const user = await prisma.user.findUnique({
            where: { email }
        });

        if (!user || !user.password) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Verify password
        const validPassword = await bcrypt.compare(password, user.password);

        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Generate token
        const token = generateToken(user.id, user.email || user.walletAddress || '');

        res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                walletAddress: user.walletAddress
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

/**
 * GET /api/auth/me
 * Get current user info (requires authentication)
 */
router.get('/me', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).json({ error: 'No token provided' });
        }

        const token = authHeader.split(' ')[1];
        const { verifyToken } = await import('../services/authService');
        const decoded = verifyToken(token);

        if (!decoded) {
            return res.status(401).json({ error: 'Invalid token' });
        }

        const user = await prisma.user.findUnique({
            where: { id: decoded.userId }
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                walletAddress: user.walletAddress
            }
        });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Failed to get user info' });
    }
});

export default router;
