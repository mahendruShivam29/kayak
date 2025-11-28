const { Kafka } = require('kafkajs');

let kafka = null;
let producer = null;
let consumer = null;

/**
 * Initialize Kafka client
 */
function initKafka() {
    if (kafka) {
        return kafka;
    }

    const brokers = (process.env.KAFKA_BOOTSTRAP_SERVERS || 'localhost:29092').split(',');

    kafka = new Kafka({
        clientId: 'booking-billing-service',
        brokers: brokers,
        retry: {
            retries: 5,
            initialRetryTime: 300
        }
    });

    console.log(`✅ Kafka client initialized with brokers: ${brokers.join(', ')}`);
    return kafka;
}

/**
 * Get or create Kafka producer
 */
async function getProducer() {
    if (producer) {
        return producer;
    }

    const kafkaClient = initKafka();
    producer = kafkaClient.producer();

    await producer.connect();
    console.log('✅ Kafka producer connected');

    return producer;
}

/**
 * Get or create Kafka consumer
 */
async function getConsumer(groupId) {
    if (consumer) {
        return consumer;
    }

    const kafkaClient = initKafka();
    consumer = kafkaClient.consumer({
        groupId: groupId || process.env.KAFKA_GROUP_ID || 'booking-billing-group'
    });

    await consumer.connect();
    console.log(`✅ Kafka consumer connected (group: ${groupId})`);

    return consumer;
}

/**
 * Publish booking event to Kafka
 * @param {String} bookingId 
 * @param {Object} eventData 
 */
async function publishBookingEvent(bookingId, eventData) {
    try {
        const producerInstance = await getProducer();

        await producerInstance.send({
            topic: 'bookings.events',
            messages: [{
                key: bookingId,
                value: JSON.stringify({
                    ...eventData,
                    timestamp: new Date().toISOString()
                })
            }]
        });

        console.log(`📤 Published booking event for ${bookingId}`);
    } catch (error) {
        console.error('Failed to publish booking event:', error);
        throw error;
    }
}

/**
 * Subscribe to booking commands
 * @param {Function} handler - Message handler function
 */
async function subscribeToBookingCommands(handler) {
    try {
        const consumerInstance = await getConsumer();

        await consumerInstance.subscribe({
            topic: 'bookings.commands',
            fromBeginning: false
        });

        await consumerInstance.run({
            eachMessage: async ({ topic, partition, message }) => {
                try {
                    const command = JSON.parse(message.value.toString());
                    console.log(`📥 Received booking command:`, command);

                    await handler(command);
                } catch (error) {
                    console.error('Error processing booking command:', error);
                    // TODO: Implement dead letter queue
                }
            }
        });

        console.log('✅ Subscribed to bookings.commands topic');
    } catch (error) {
        console.error('Failed to subscribe to booking commands:', error);
        throw error;
    }
}

/**
 * Gracefully disconnect from Kafka
 */
async function disconnectKafka() {
    try {
        if (producer) {
            await producer.disconnect();
            console.log('Kafka producer disconnected');
        }
        if (consumer) {
            await consumer.disconnect();
            console.log('Kafka consumer disconnected');
        }
    } catch (error) {
        console.error('Error disconnecting from Kafka:', error);
    }
}

module.exports = {
    initKafka,
    getProducer,
    getConsumer,
    publishBookingEvent,
    subscribeToBookingCommands,
    disconnectKafka
};
