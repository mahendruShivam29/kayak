-- Setup script for Travel System Database
-- Run this as MySQL root user

-- Create database
CREATE DATABASE IF NOT EXISTS travel_system;

-- Create user (use localhost for local connections)
CREATE USER IF NOT EXISTS 'travel_user'@'localhost' IDENTIFIED BY 'travel_password_123';
CREATE USER IF NOT EXISTS 'travel_user'@'%' IDENTIFIED BY 'travel_password_123';

-- Grant privileges
GRANT ALL PRIVILEGES ON travel_system.* TO 'travel_user'@'localhost';
GRANT ALL PRIVILEGES ON travel_system.* TO 'travel_user'@'%';

-- Apply changes
FLUSH PRIVILEGES;

-- Show databases to verify
SHOW DATABASES;

-- Show users
SELECT user, host FROM mysql.user WHERE user = 'travel_user';
