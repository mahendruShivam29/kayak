const { createClient } = require('redis');
const crypto = require('crypto');

let redisClient = null;

/**
 * Initialize Redis client
 */
async function initRedisClient() {
    if (redisClient) {
        return redisClient;
    }

    const enableCaching = process.env.ENABLE_REDIS_CACHING === 'true';
    
    if (!enableCaching) {
        console.log('⚠️  Redis caching is disabled');
        return null;
    }

    try {
        redisClient = createClient({
            socket: {
                host: process.env.REDIS_HOST || 'localhost',
                port: parseInt(process.env.REDIS_PORT) || 6379
            },
            password: process.env.REDIS_PASSWORD || undefined
        });

        redisClient.on('error', (err) => {
            console.error('Redis Client Error:', err);
        });

        redisClient.on('connect', () => {
            console.log('✅ Redis client connected');
        });

        await redisClient.connect();
        return redisClient;

    } catch (error) {
        console.error('Failed to initialize Redis:', error);
        return null;
    }
}

/**
 * Hash query object to create cache key
 * @param {Object} query - Query parameters
 * @returns {String} - Hashed key
 */
function hashQuery(query) {
    const sortedQuery = Object.keys(query)
        .sort()
        .reduce((acc, key) => {
            acc[key] = query[key];
            return acc;
        }, {});
    
    const queryString = JSON.stringify(sortedQuery);
    return crypto.createHash('md5').update(queryString).digest('hex');
}

/**
 * Get data from cache or execute callback and cache the result
 * @param {String} key - Cache key
 * @param {Number} ttl - Time to live in seconds
 * @param {Function} callback - Async function to execute if cache miss
 * @returns {Object} - Data with cached flag
 */
async function getOrSetCache(key, ttl, callback) {
    const client = await initRedisClient();
    
    // If Redis is not available or disabled, just execute callback
    if (!client) {
        const data = await callback();
        return { data, cached: false };
    }

    try {
        // Try to get from cache
        const cached = await client.get(key);
        
        if (cached) {
            console.log(`✅ Cache HIT: ${key}`);
            return { data: JSON.parse(cached), cached: true };
        }

        console.log(`❌ Cache MISS: ${key}`);
        
        // Execute callback to get fresh data
        const data = await callback();
        
        // Store in cache
        await client.setEx(key, ttl, JSON.stringify(data));
        
        return { data, cached: false };

    } catch (error) {
        console.error('Redis operation error:', error);
        // Fallback to callback without caching
        const data = await callback();
        return { data, cached: false };
    }
}

/**
 * Invalidate cache by pattern
 * @param {String} pattern - Redis key pattern (e.g., 'search:flights:*')
 */
async function invalidateCache(pattern) {
    const client = await initRedisClient();
    
    if (!client) {
        return;
    }

    try {
        const keys = await client.keys(pattern);
        if (keys.length > 0) {
            await client.del(keys);
            console.log(`🗑️  Invalidated ${keys.length} cache entries matching: ${pattern}`);
        }
    } catch (error) {
        console.error('Cache invalidation error:', error);
    }
}

module.exports = {
    initRedisClient,
    hashQuery,
    getOrSetCache,
    invalidateCache
};
