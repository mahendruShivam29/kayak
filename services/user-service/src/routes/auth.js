const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { userRegistrationSchema, userLoginSchema } = require('../utils/validation');
const { hashPassword, comparePassword } = require('../utils/password');
const { generateToken } = require('../utils/jwt');

const router = express.Router();
const prisma = new PrismaClient();

/**
 * POST /register
 * Register a new user
 */
router.post('/register', async (req, res) => {
    try {
        // Validate request body
        const validatedData = userRegistrationSchema.parse(req.body);

        // Check if user already exists
        const existingUserById = await prisma.user.findUnique({
            where: { userId: validatedData.userId }
        });

        if (existingUserById) {
            return res.status(409).json({
                error: {
                    code: 'USER_EXISTS',
                    message: 'User ID (SSN) already registered'
                }
            });
        }

        const existingUserByEmail = await prisma.user.findUnique({
            where: { email: validatedData.email }
        });

        if (existingUserByEmail) {
            return res.status(409).json({
                error: {
                    code: 'EMAIL_EXISTS',
                    message: 'Email already registered'
                }
            });
        }

        // Hash password
        const passwordHash = await hashPassword(validatedData.password);

        // Create user in database
        const { password, ...userData } = validatedData;
        const user = await prisma.user.create({
            data: {
                ...userData,
                passwordHash
            },
            select: {
                userId: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
                createdAt: true
            }
        });

        // Generate JWT token
        const token = generateToken(user);

        res.status(201).json({
            token,
            user
        });

    } catch (error) {
        if (error.name === 'ZodError') {
            return res.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid request data',
                    details: error.errors
                }
            });
        }

        console.error('Registration error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to register user'
            }
        });
    }
});

/**
 * POST /login
 * Authenticate user and return JWT token
 */
router.post('/login', async (req, res) => {
    try {
        // Validate request body
        const { email, password } = userLoginSchema.parse(req.body);

        // Fetch user from database
        const user = await prisma.user.findUnique({
            where: { email },
            select: {
                userId: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
                passwordHash: true
            }
        });

        if (!user) {
            return res.status(401).json({
                error: {
                    code: 'UNAUTHORIZED',
                    message: 'Invalid credentials'
                }
            });
        }

        // Verify password
        const isValidPassword = await comparePassword(password, user.passwordHash);

        if (!isValidPassword) {
            return res.status(401).json({
                error: {
                    code: 'UNAUTHORIZED',
                    message: 'Invalid credentials'
                }
            });
        }

        // Remove passwordHash from response
        const { passwordHash, ...userWithoutPassword } = user;

        // Generate JWT token
        const token = generateToken(userWithoutPassword);

        res.json({
            token,
            user: userWithoutPassword
        });

    } catch (error) {
        if (error.name === 'ZodError') {
            return res.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid request data',
                    details: error.errors
                }
            });
        }

        console.error('Login error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to login'
            }
        });
    }
});

module.exports = router;

