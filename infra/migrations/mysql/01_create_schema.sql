-- MySQL Schema Creation Script
-- Database: travel_system
-- Purpose: Transactional data for users, listings, bookings, and billing

-- ============================================
-- Users Table
-- ============================================

CREATE TABLE IF NOT EXISTS users (
  userId VARCHAR(11) PRIMARY KEY COMMENT 'SSN format: NNN-NN-NNNN',
  firstName VARCHAR(100) NOT NULL,
  lastName VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  passwordHash VARCHAR(255) NOT NULL,
  address VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(50) COMMENT '2-letter code or full state name',
  zipCode VARCHAR(10) COMMENT '##### or #####-####',
  phone VARCHAR(20),
  profileImageUrl VARCHAR(500),
  role VARCHAR(20) DEFAULT 'user',
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_userId (userId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Flights Table
-- ============================================

CREATE TABLE IF NOT EXISTS flights (
  flightId VARCHAR(50) PRIMARY KEY,
  airline VARCHAR(100) NOT NULL,
  departureAirport VARCHAR(10) NOT NULL COMMENT 'IATA code',
  arrivalAirport VARCHAR(10) NOT NULL COMMENT 'IATA code',
  departureDateTime DATETIME NOT NULL,
  arrivalDateTime DATETIME NOT NULL,
  duration INT NOT NULL COMMENT 'Duration in minutes',
  class ENUM('economy', 'premium_economy', 'business', 'first') DEFAULT 'economy',
  price DECIMAL(10, 2) NOT NULL,
  totalSeats INT NOT NULL,
  availableSeats INT NOT NULL,
  rating DECIMAL(2, 1) DEFAULT 0.0,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_departure (departureAirport, arrivalAirport, departureDateTime),
  INDEX idx_price (price)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Hotels Table
-- ============================================

CREATE TABLE IF NOT EXISTS hotels (
  hotelId VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  address VARCHAR(255) NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(50) NOT NULL,
  zipCode VARCHAR(10) NOT NULL,
  starRating INT NOT NULL CHECK (starRating BETWEEN 1 AND 5),
  numRooms INT NOT NULL,
  roomTypes JSON COMMENT 'Array of room types',
  pricePerNight DECIMAL(10, 2) NOT NULL,
  amenities JSON COMMENT 'Array of amenities',
  rating DECIMAL(2, 1) DEFAULT 0.0,
  imageUrls JSON COMMENT 'Array of image URLs',
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_location (city, state),
  INDEX idx_price (pricePerNight),
  INDEX idx_stars (starRating)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Cars Table
-- ============================================

CREATE TABLE IF NOT EXISTS cars (
  carId VARCHAR(50) PRIMARY KEY,
  carType VARCHAR(50) NOT NULL COMMENT 'Compact, SUV, Luxury, etc.',
  providerName VARCHAR(100) NOT NULL,
  modelYear INT NOT NULL,
  transmissionType ENUM('automatic', 'manual') DEFAULT 'automatic',
  seats INT NOT NULL,
  dailyPrice DECIMAL(10, 2) NOT NULL,
  availabilityStatus ENUM('available', 'reserved', 'maintenance') DEFAULT 'available',
  rating DECIMAL(2, 1) DEFAULT 0.0,
  location VARCHAR(100) NOT NULL COMMENT 'Pickup location',
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_type_location (carType, location),
  INDEX idx_price (dailyPrice)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Bookings Table
-- ============================================

CREATE TABLE IF NOT EXISTS bookings (
  bookingId VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(11) NOT NULL,
  bookingType ENUM('flight', 'hotel', 'car') NOT NULL,
  listingId VARCHAR(50) NOT NULL COMMENT 'flightId, hotelId, or carId',
  status ENUM('pending', 'confirmed', 'cancelled', 'completed') DEFAULT 'pending',
  bookingDate DATETIME DEFAULT CURRENT_TIMESTAMP,
  checkInDate DATE,
  checkOutDate DATE,
  guests INT DEFAULT 1,
  totalAmount DECIMAL(10, 2) NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user (userId),
  INDEX idx_listing (listingId),
  INDEX idx_status (status),
  INDEX idx_booking_date (bookingDate),
  FOREIGN KEY (userId) REFERENCES users(userId) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Billing Table
-- ============================================

CREATE TABLE IF NOT EXISTS billing (
  billingId VARCHAR(50) PRIMARY KEY,
  bookingId VARCHAR(50) NOT NULL,
  userId VARCHAR(11) NOT NULL,
  transactionDate DATETIME DEFAULT CURRENT_TIMESTAMP,
  totalAmount DECIMAL(10, 2) NOT NULL,
  paymentMethod VARCHAR(50) NOT NULL COMMENT 'credit_card, debit_card, paypal, etc.',
  transactionStatus ENUM('pending', 'completed', 'failed', 'refunded') DEFAULT 'pending',
  invoiceDetails JSON COMMENT 'Invoice breakdown and metadata',
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_booking (bookingId),
  INDEX idx_user (userId),
  INDEX idx_status (transactionStatus),
  INDEX idx_transaction_date (transactionDate),
  FOREIGN KEY (bookingId) REFERENCES bookings(bookingId) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES users(userId) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Reviews Table (Optional - for future use)
-- ============================================

CREATE TABLE IF NOT EXISTS reviews (
  reviewId VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(11) NOT NULL,
  listingId VARCHAR(50) NOT NULL,
  listingType ENUM('flight', 'hotel', 'car') NOT NULL,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user (userId),
  INDEX idx_listing (listingId, listingType),
  INDEX idx_rating (rating),
  FOREIGN KEY (userId) REFERENCES users(userId) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Admin Users (Optional)
-- ============================================

CREATE TABLE IF NOT EXISTS admins (
  adminId VARCHAR(50) PRIMARY KEY,
  firstName VARCHAR(100) NOT NULL,
  lastName VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  passwordHash VARCHAR(255) NOT NULL,
  role ENUM('super_admin', 'listing_manager', 'billing_manager', 'support') DEFAULT 'support',
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Seed Some Sample Data (Optional)
-- ============================================

-- Sample admin user (password: Admin123!)
INSERT INTO admins (adminId, firstName, lastName, email, passwordHash, role) VALUES
('ADM001', 'System', 'Administrator', 'admin@travel.local', '$2a$10$dummyHashForExample', 'super_admin')
ON DUPLICATE KEY UPDATE adminId=adminId;

-- Note: Seed data for flights, hotels, cars should be added via seed scripts
-- See /infra/seeds/ directory for JSON-based seed files

COMMIT;
