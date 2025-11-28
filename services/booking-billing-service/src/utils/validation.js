const { z } = require('zod');

// ============================================
// Booking Validation Schemas
// ============================================

const bookingCreateSchema = z.object({
    userId: z.string().min(1).max(11),
    bookingType: z.enum(['flight', 'hotel', 'car']),
    listingId: z.string().min(1).max(50),
    checkInDate: z.string().datetime().optional(),
    checkOutDate: z.string().datetime().optional(),
    departureDate: z.string().datetime().optional(),
    returnDate: z.string().datetime().optional(),
    guests: z.number().int().positive().default(1),
    totalAmount: z.number().positive(),
    traceId: z.string().optional()
});

const bookingUpdateSchema = z.object({
    status: z.enum(['pending', 'confirmed', 'cancelled']).optional(),
    checkInDate: z.string().datetime().optional(),
    checkOutDate: z.string().datetime().optional(),
    guests: z.number().int().positive().optional(),
    totalAmount: z.number().positive().optional()
});

const bookingSearchSchema = z.object({
    userId: z.string().optional(),
    bookingType: z.enum(['flight', 'hotel', 'car']).optional(),
    status: z.enum(['pending', 'confirmed', 'cancelled']).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional()
});

// ============================================
// Billing Validation Schemas
// ============================================

const billingCreateSchema = z.object({
    userId: z.string().min(1).max(11),
    bookingType: z.enum(['flight', 'hotel', 'car']),
    bookingId: z.string().min(1).max(50),
    totalAmountPaid: z.number().positive(),
    paymentMethod: z.enum(['credit_card', 'debit_card', 'paypal', 'bank_transfer', 'cash']),
    transactionStatus: z.enum(['pending', 'completed', 'failed', 'refunded']).default('pending'),
    invoiceDetails: z.object({
        invoiceNumber: z.string().optional(),
        items: z.array(z.object({
            description: z.string(),
            amount: z.number()
        })).optional(),
        taxes: z.number().optional(),
        fees: z.number().optional()
    }).optional(),
    cardLast4: z.string().length(4).optional(),
    transactionId: z.string().optional()
});

const billingUpdateSchema = z.object({
    transactionStatus: z.enum(['pending', 'completed', 'failed', 'refunded']).optional(),
    invoiceDetails: z.any().optional(),
    transactionId: z.string().optional()
});

const billingSearchSchema = z.object({
    userId: z.string().optional(),
    bookingType: z.enum(['flight', 'hotel', 'car']).optional(),
    transactionStatus: z.enum(['pending', 'completed', 'failed', 'refunded']).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional()
});

// ============================================
// Payment Processing Schema
// ============================================

const paymentProcessSchema = z.object({
    bookingId: z.string().min(1),
    paymentMethod: z.enum(['credit_card', 'debit_card', 'paypal', 'bank_transfer']),
    cardNumber: z.string().optional(),
    cardExpiry: z.string().optional(),
    cardCvv: z.string().optional(),
    paypalEmail: z.string().email().optional()
});

module.exports = {
    // Booking schemas
    bookingCreateSchema,
    bookingUpdateSchema,
    bookingSearchSchema,

    // Billing schemas
    billingCreateSchema,
    billingUpdateSchema,
    billingSearchSchema,

    // Payment schema
    paymentProcessSchema
};
