const mongoose = require('mongoose');

const paymentHistorySchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    obligation_id: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    obligation_type: {
        type: String,
        enum: ['loan', 'debt'],
        required: true
    },
    payment_date: {
        type: Date,
        required: true
    },
    amount_paid: {
        type: Number,
        required: true
    },
    principal_paid: {
        type: Number,
        required: true
    },
    interest_paid: {
        type: Number,
        required: true
    },
    payment_frequency: {
        type: String,
        enum: ['weekly', 'monthly', 'yearly'],
        required: true
    },
    remaining_balance: {
        type: Number,
        required: true
    },
    payment_status: {
        type: String,
        enum: ['pending', 'completed', 'failed'],
        default: 'completed'
    },
    payment_method: {
        type: String,
        required: true
    },
    transaction_reference: String,
    notes: String
}, {
    timestamps: true
});

// Index for faster queries
paymentHistorySchema.index({ user_id: 1, obligation_type: 1, obligation_id: 1 });
paymentHistorySchema.index({ payment_date: 1 });

module.exports = mongoose.model('PaymentHistory', paymentHistorySchema); 