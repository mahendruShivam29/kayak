const { z } = require('zod');

// ============================================
// US State Validation
// ============================================

const US_STATES = {
    // Two-letter codes
    'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas',
    'CA': 'California', 'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware',
    'FL': 'Florida', 'GA': 'Georgia', 'HI': 'Hawaii', 'ID': 'Idaho',
    'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa', 'KS': 'Kansas',
    'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine', 'MD': 'Maryland',
    'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota', 'MS': 'Mississippi',
    'MO': 'Missouri', 'MT': 'Montana', 'NE': 'Nebraska', 'NV': 'Nevada',
    'NH': 'New Hampshire', 'NJ': 'New Jersey', 'NM': 'New Mexico', 'NY': 'New York',
    'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio', 'OK': 'Oklahoma',
    'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island', 'SC': 'South Carolina',
    'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas', 'UT': 'Utah',
    'VT': 'Vermont', 'VA': 'Virginia', 'WA': 'Washington', 'WV': 'West Virginia',
    'WI': 'Wisconsin', 'WY': 'Wyoming'
};

function isValidState(state) {
    if (!state) return false;
    const upperState = state.toUpperCase();

    // Check if it's a 2-letter code
    if (US_STATES[upperState]) return true;

    // Check if it's a full state name
    const stateValues = Object.values(US_STATES).map(s => s.toUpperCase());
    return stateValues.includes(upperState);
}

// ============================================
// SSN Validation (User ID format)
// ============================================

const SSN_REGEX = /^\d{3}-\d{2}-\d{4}$/;

function isValidSSN(ssn) {
    return SSN_REGEX.test(ssn);
}

// ============================================
// ZIP Code Validation
// ============================================

const ZIP_REGEX = /^\d{5}(-\d{4})?$/;

function isValidZipCode(zipCode) {
    return ZIP_REGEX.test(zipCode);
}

// ============================================
// Zod Schemas for API Validation
// ============================================

const userRegistrationSchema = z.object({
    userId: z.string().regex(SSN_REGEX, 'User ID must be in SSN format: NNN-NN-NNNN'),
    firstName: z.string().min(1).max(100),
    lastName: z.string().min(1).max(100),
    email: z.string().email(),
    password: z.string()
        .min(8, 'Password must be at least 8 characters')
        .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
        .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
        .regex(/[0-9]/, 'Password must contain at least one number')
        .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
    address: z.string().max(255).optional(),
    city: z.string().max(100).optional(),
    state: z.string().refine(isValidState, 'Invalid US state').optional(),
    zipCode: z.string().regex(ZIP_REGEX, 'ZIP code must be ##### or #####-####').optional(),
    phone: z.string().max(20).optional(),
    profileImageUrl: z.string().url().max(500).optional()
});

const userLoginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1)
});

const userUpdateSchema = z.object({
    firstName: z.string().min(1).max(100).optional(),
    lastName: z.string().min(1).max(100).optional(),
    email: z.string().email().optional(),
    address: z.string().max(255).optional(),
    city: z.string().max(100).optional(),
    state: z.string().refine(isValidState, 'Invalid US state').optional(),
    zipCode: z.string().regex(ZIP_REGEX, 'ZIP code must be ##### or #####-####').optional(),
    phone: z.string().max(20).optional(),
    profileImageUrl: z.string().url().max(500).optional(),
    // Payment details
    creditCardLast4: z.string().length(4).regex(/^\d{4}$/, 'Must be 4 digits').optional(),
    creditCardType: z.enum(['Visa', 'Mastercard', 'Amex', 'Discover', 'Other']).optional(),
    creditCardExpiry: z.string().regex(/^\d{2}\/\d{2}$/, 'Expiry must be MM/YY format').optional()
});

const reviewCreateSchema = z.object({
    userId: z.string().regex(SSN_REGEX, 'User ID must be in SSN format'),
    listingId: z.string().min(1).max(50),
    listingType: z.enum(['flight', 'hotel', 'car']),
    rating: z.number().int().min(1).max(5),
    comment: z.string().max(5000).optional()
});

const reviewUpdateSchema = z.object({
    rating: z.number().int().min(1).max(5).optional(),
    comment: z.string().max(5000).optional()
});

module.exports = {
    isValidState,
    isValidSSN,
    isValidZipCode,
    userRegistrationSchema,
    userLoginSchema,
    userUpdateSchema,
    reviewCreateSchema,
    reviewUpdateSchema,
    US_STATES
};

