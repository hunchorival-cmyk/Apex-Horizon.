/**
 * APEX HORIZON BANKING CORE API - PRODUCTION SERVER
 * -------------------------------------------------
 * The backbone of the Apex Horizon online banking platform.
 */

require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

// Route Imports
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const accountRoutes = require('./routes/accounts');
const adminRoutes = require('./routes/admin');
const transactionRoutes = require('./routes/transactions');

const app = express();
const PORT = process.env.PORT || 3000;

// --- APEX HORIZON SECURITY & PERFORMANCE MIDDLEWARE ---
app.use(helmet()); 
app.use(cors({ 
    origin: process.env.CLIENT_URL, 
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(compression());
app.use(morgan('combined')); 
app.use(express.json({ limit: '10kb' })); 
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// --- APEX HORIZON DATABASE CONNECTION ---
const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.DB_URI, {
            serverSelectionTimeoutMS: 5000,
            autoIndex: true
        });
        console.log(`[APEX HORIZON] Connected to Database: ${conn.connection.host}`);
    } catch (err) {
        console.error(`[APEX HORIZON FATAL] Database connection failed: ${err.message}`);
        process.exit(1);
    }
};

// --- APEX HORIZON API ROUTE REGISTRATION ---
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/user', userRoutes);
app.use('/api/v1/accounts', accountRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/transactions', transactionRoutes);

// Health Check
app.get('/api/v1/health', (req, res) => res.status(200).json({ 
    platform: 'Apex Horizon', 
    status: 'HEALTHY', 
    uptime: process.uptime() 
}));

// --- ERROR HANDLING ---
app.use((req, res, next) => res.status(404).json({ success: false, message: 'Apex Horizon: Endpoint not found' }));

app.use((err, req, res, next) => {
    console.error(`[APEX HORIZON ERROR] ${err.stack}`);
    res.status(err.status || 500).json({ 
        success: false, 
        message: err.message || 'Apex Horizon: Internal Server Error' 
    });
});

// --- SERVER STARTUP & SHUTDOWN ---
const startServer = async () => {
    await connectDB();
    
    const server = app.listen(PORT, () => {
        console.log(`[APEX HORIZON] Banking Platform active on port ${PORT}`);
        console.log(`[APEX HORIZON] Environment: ${process.env.NODE_ENV || 'development'}`);
    });

    const shutdown = async () => {
        console.log('[APEX HORIZON] Shutdown initiated...');
        server.close(async () => {
            await mongoose.connection.close(false);
            console.log('[APEX HORIZON] Database disconnected. Service stopped.');
            process.exit(0);
        });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
};

startServer();
