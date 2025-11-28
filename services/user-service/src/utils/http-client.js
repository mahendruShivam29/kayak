const axios = require('axios');

const BOOKING_SERVICE_URL = process.env.BOOKING_SERVICE_URL || 'http://localhost:4003';
const REQUEST_TIMEOUT = parseInt(process.env.SERVICE_TIMEOUT) || 5000;

/**
 * Fetch user's bookings from Booking Service
 * @param {String} userId - User's SSN
 * @param {Object} query - Optional query params (status, bookingType, etc.)
 * @returns {Promise<Object>} Bookings data
 */
async function getUserBookings(userId, query = {}) {
    try {
        const response = await axios.get(`${BOOKING_SERVICE_URL}/bookings/user/${userId}`, {
            params: query,
            timeout: REQUEST_TIMEOUT
        });

        return response.data;
    } catch (error) {
        console.error('Error fetching user bookings:', error.message);

        if (error.code === 'ECONNREFUSED') {
            throw new Error('Booking service is unavailable');
        }

        if (error.response) {
            throw new Error(error.response.data.error?.message || 'Failed to fetch bookings');
        }

        throw new Error('Error communicating with booking service');
    }
}

/**
 * Check if booking service is healthy
 * @returns {Promise<Boolean>}
 */
async function isBookingServiceHealthy() {
    try {
        const response = await axios.get(`${BOOKING_SERVICE_URL}/health`, {
            timeout: 2000
        });
        return response.data.status === 'healthy';
    } catch (error) {
        return false;
    }
}

module.exports = {
    getUserBookings,
    isBookingServiceHealthy
};
