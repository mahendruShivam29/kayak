const express = require('express');
const { userRegistrationSchema, userLoginSchema } = require('../utils/validation');
const { hashPassword, comparePassword } = require('../utils/password');
const { generateToken } = require('../utils/jwt');

const router = express.Router();

/**
 * POST /register
 * Register a new user
 * 
 * TODO: Implement actual Prisma database insertion
 * Currently returns stubbed response for contract-first development
 */
router.post('/register', async (req, res) => {
    try {
        // Validate request body
        const validatedData = userRegistrationSchema.parse(req.body);

        // TODO: Check if user already exists in database
        // const existingUser = await prisma.user.findUnique({ where: { userId: validatedData.userId } });
        // if (existingUser) {
        //   return res.status(409).json({ error: { code: 'USER_EXISTS', message: 'User ID already exists' } });
        // }

        // TODO: Hash password
        // const passwordHash = await hashPassword(validatedData.password);

        // TODO: Create user in database
        // const user = await prisma.user.create({
        //   data: {
        //     ...validatedData,
        //     passwordHash,
        //     password: undefined
        //   }
        // });

        // STUBBED RESPONSE - Replace with actual database query
        const user = {
            userId: validatedData.userId,
            firstName: validatedData.firstName,
            lastName: validatedData.lastName,
            email: validatedData.email,
            role: 'user'
        };

        // Generate JWT token
        const token = generateToken(user);

        res.status(201).json({
            token,
            user: {
                userId: user.userId,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role
            }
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
 * 
 * TODO: Implement actual database lookup and password verification
 * Currently returns stubbed response
 */
router.post('/login', async (req, res) => {
    try {
        // Validate request body
        const { email, password } = userLoginSchema.parse(req.body);

        // TODO: Fetch user from database
        // const user = await prisma.user.findUnique({ where: { email } });
        // if (!user) {
        //   return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid credentials' } });
        // }

        // TODO: Verify password
        // const isValidPassword = await comparePassword(password, user.passwordHash);
        // if (!isValidPassword) {
        //   return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid credentials' } });
        // }

        // STUBBED RESPONSE - Replace with actual database query
        const user = {
            userId: '123-45-6789',
            firstName: 'Jane',
            lastName: 'Doe',
            email: email,
            role: 'user'
        };

        // Generate JWT token
        const token = generateToken(user);

        res.json({
            token,
            user: {
                userId: user.userId,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role
            }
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
