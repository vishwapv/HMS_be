const mongoose = require('mongoose');

const ExpenseSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        required: true
    },
    category: {
        type: String,
        required: true,
        enum: ['food', 'travel', 'metro', 'clothes', 'utilities', 'entertainment', 'health', 'education', 'other']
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

module.exports = mongoose.model('expense', ExpenseSchema); 