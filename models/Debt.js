const mongoose = require('mongoose');

const DebtSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        required: true
    },
    person_name: {
        type: String,
        required: true
    },
    type: {
        type: String,
        required: true,
        enum: ['personal', 'business', 'credit_card', 'other']
    },
    amount: {
        type: Number,
        required: true
    },
    interest_rate: {
        type: Number,
        required: true,
        default: 0
    },
    start_date: {
        type: Date,
        required: true,
        default: Date.now
    },
    due_date: {
        type: Date,
        required: true
    },
    payment_frequency: {
        type: String,
        enum: ['daily', 'weekly', 'monthly', 'yearly'],
        required: true,
        default: 'monthly'
    },
    monthly_payment: {
        type: Number,
        required: true
    },
    total_paid: {
        type: Number,
        default: 0
    },
    remaining_amount: {
        type: Number,
        required: true
    },
    business_details: new mongoose.Schema({
        name: {
            type: String,
            required: function () { return this.type === 'business'; }
        },
        business_type: {
            type: String,
            required: function () { return this.type === 'business'; }
        },
        expected_monthly_income: {
            type: Number,
            required: function () { return this.type === 'business'; }
        },
        actual_monthly_income: {
            type: Number,
            default: 0
        }
    }, { _id: false }),
    income_allocations: [{
        income_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'income',
            required: true
        },
        allocation_percentage: {
            type: Number,
            required: true,
            min: 0,
            max: 100
        },
        allocation_amount: {
            type: Number,
            required: true,
            min: 0
        },
        priority: {
            type: Number,
            default: 1
        }
    }],
    repayment_strategy: {
        primary_source: {
            type: String,
            enum: ['business', 'personal'],
            default: 'business'
        },
        auto_switch_to_personal: {
            type: Boolean,
            default: true
        },
        minimum_business_income_threshold: {
            type: Number
        },
        use_percentage_based: {
            type: Boolean,
            default: false
        }
    },
    description: String,
    is_paid: {
        type: Boolean,
        default: false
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

module.exports = mongoose.model('debt', DebtSchema); 