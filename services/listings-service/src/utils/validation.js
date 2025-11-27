const { z } = require('zod');

// ============================================
// Flight Validation Schemas
// ============================================

const flightCreateSchema = z.object({
    flightId: z.string().min(1).max(50),
    airlineNumber: z.string().min(1).max(50),
    airlineName: z.string().min(1).max(100),
    departureAirport: z.string().length(3).or(z.string().length(4)), // 3 or 4 letter code
    arrivalAirport: z.string().length(3).or(z.string().length(4)),
    departureDateTime: z.string().datetime().or(z.date()),
    arrivalDateTime: z.string().datetime().or(z.date()),
    duration: z.number().int().positive(),
    flightClass: z.enum(['economy', 'business', 'first']),
    fare: z.number().positive(),
    totalSeats: z.number().int().positive(),
    profileImage: z.string().url().optional(),
    economyReward: z.number().nonnegative().optional(),
    businessReward: z.number().nonnegative().optional(),
    firstClassReward: z.number().nonnegative().optional(),
    rating: z.number().min(0).max(5).optional(),
    reviewCount: z.number().int().nonnegative().optional()
});

const flightUpdateSchema = flightCreateSchema.partial();

const flightSearchSchema = z.object({
    from: z.string().optional(),
    to: z.string().optional(),
    date: z.string().optional(),
    passengers: z.string().optional(),
    class: z.enum(['economy', 'business', 'first']).optional(),
    maxPrice: z.string().optional(),
    airline: z.string().optional()
});

// ============================================
// Hotel Validation Schemas
// ============================================

const hotelCreateSchema = z.object({
    hotelId: z.string().min(1).max(50),
    hotelName: z.string().min(1).max(200),
    address: z.string().min(1).max(255),
    city: z.string().min(1).max(100),
    state: z.string().min(2).max(50),
    zipCode: z.string().min(5).max(10),
    starRating: z.number().int().min(1).max(5),
    numRooms: z.number().int().positive(),
    roomType: z.string().min(1).max(100),
    pricePerNight: z.number().positive(),
    amenities: z.array(z.string()).default([]),
    profileImage: z.string().url().optional(),
    guestReviews: z.string().optional(),
    rating: z.number().min(0).max(5).optional(),
    reviewCount: z.number().int().nonnegative().optional()
});

const hotelUpdateSchema = hotelCreateSchema.partial();

const hotelSearchSchema = z.object({
    city: z.string().optional(),
    state: z.string().optional(),
    checkIn: z.string().optional(),
    checkOut: z.string().optional(),
    guests: z.string().optional(),
    minStars: z.string().optional(),
    maxPrice: z.string().optional()
});

// ============================================
// Car Validation Schemas
// ============================================

const carCreateSchema = z.object({
    carId: z.string().min(1).max(50),
    companyName: z.string().min(1).max(100),
    modelName: z.string().min(1).max(100),
    carType: z.string().min(1).max(50),
    transmissionType: z.enum(['Automatic', 'Manual']),
    numSeats: z.number().int().positive(),
    dailyFamilyPrice: z.number().positive(),
    location: z.string().min(1).max(100),
    availabilityStatus: z.enum(['available', 'rented', 'maintenance']),
    profileImage: z.string().url().optional(),
    rating: z.number().min(0).max(5).optional(),
    reviewCount: z.number().int().nonnegative().optional()
});

const carUpdateSchema = carCreateSchema.partial();

const carSearchSchema = z.object({
    location: z.string().optional(),
    pickupDate: z.string().optional(),
    returnDate: z.string().optional(),
    carType: z.string().optional(),
    maxPrice: z.string().optional(),
    transmission: z.string().optional()
});

module.exports = {
    // Flight schemas
    flightCreateSchema,
    flightUpdateSchema,
    flightSearchSchema,

    // Hotel schemas
    hotelCreateSchema,
    hotelUpdateSchema,
    hotelSearchSchema,

    // Car schemas
    carCreateSchema,
    carUpdateSchema,
    carSearchSchema
};
