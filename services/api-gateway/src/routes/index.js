const express = require('express');
const { createProxyRouter } = require('../utils/proxy');
const { authenticateToken, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// ============================================
// Service URL Configuration
// ============================================

const services = {
    user: process.env.USER_SERVICE_URL || 'http://user-service:4001',
    listings: process.env.LISTINGS_SERVICE_URL || 'http://listings-service:4002',
    bookingBilling: process.env.BOOKING_BILLING_SERVICE_URL || 'http://booking-billing-service:4003',
    analytics: process.env.ANALYTICS_SERVICE_URL || 'http://analytics-service:4004',
    aiConcierge: process.env.AI_CONCIERGE_URL || 'http://ai-concierge:8001'
};

// ============================================
// User Service Routes
// ============================================

// Public routes (no authentication required)
router.use('/users/login', createProxyRouter(services.user, '/login'));
router.use('/users/register', createProxyRouter(services.user, '/register'));

// Protected routes (authentication required)
router.use('/users', authenticateToken, createProxyRouter(services.user, ''));

// ============================================
// Listings Service Routes (Retrieval Service)
// Maps to professor's "Retrieval Service" layer
// ============================================

// Search endpoints - optional auth (personalized results if authenticated)
router.use('/listings/flights/search', optionalAuth, createProxyRouter(services.listings, '/flights/search'));
router.use('/listings/hotels/search', optionalAuth, createProxyRouter(services.listings, '/hotels/search'));
router.use('/listings/cars/search', optionalAuth, createProxyRouter(services.listings, '/cars/search'));

// Admin listing management - requires authentication
router.use('/listings', authenticateToken, createProxyRouter(services.listings, ''));

// ============================================
// Booking & Billing Service Routes (Transaction Service)
// Maps to professor's "Transaction Service" layer
// ============================================

router.use('/bookings', authenticateToken, createProxyRouter(services.bookingBilling, '/bookings'));
router.use('/billing', authenticateToken, createProxyRouter(services.bookingBilling, '/billing'));

// ============================================
// Analytics Service Routes (Back End Service)
// Maps to professor's "Back End Service" layer
// ============================================

// Admin-only analytics endpoints (TODO: add role-based authorization)
router.use('/analytics', authenticateToken, createProxyRouter(services.analytics, ''));

// ============================================
// AI Concierge Routes (Front End Service)
// Maps to professor's "Front End Service" layer
// Provides real-time AI recommendations
// ============================================

router.use('/concierge', authenticateToken, createProxyRouter(services.aiConcierge, ''));

// ============================================
// Gateway Info Endpoint
// ============================================

router.get('/info', (req, res) => {
    res.json({
        gateway: 'API Gateway v1.0',
        services: Object.keys(services),
        timestamp: new Date().toISOString()
    });
});

module.exports = router;
