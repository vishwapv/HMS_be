const mongoose = require('mongoose');

const InvestmentSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        required: true
    },
    type: {
        type: String,
        required: true,
        enum: ['stocks', 'mutual_funds', 'fixed_deposit', 'real_estate', 'crypto', 'other']
    },
    amount: {
        type: Number,
        required: true
    },
    frequency: {
        type: String,
        enum: ['daily', 'weekly', 'monthly', 'yearly'],
        required: true
    },
    date: {
        type: Date,
        required: true
    },
    description: String,
    expected_return: {
        type: Number,
        required: true
    },
    is_active: {
        type: Number,
        default: 1
    },
    created_at: {
        type: Date,
        default: Date.now
    },
    updated_at: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('investment', InvestmentSchema); 