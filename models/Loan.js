const mongoose = require('mongoose');

const LoanSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        required: true
    },
    type: {
        type: String,
        required: true,
        enum: ['personal', 'home', 'car', 'education', 'business', 'other']
    },
    amount: {
        type: Number,
        required: true
    },
    interest_rate: {
        type: Number,
        required: true
    },
    start_date: {
        type: Date,
        required: true
    },
    end_date: {
        type: Date,
        required: true
    },
    lender: {
        type: String,
        required: true
    },
    monthly_payment: {
        type: Number,
        required: true
    },
    remaining_amount: {
        type: Number,
        required: true
    },
    business_details: new mongoose.Schema({
        name: {
            type: String,
            required: function () { return this.parent().type === 'business'; }
        },
        business_type: {
            type: String,
            required: function () { return this.parent().type === 'business'; }
        },
        expected_monthly_income: {
            type: Number,
            required: function () { return this.parent().type === 'business'; }
        },
        actual_monthly_income: {
            type: Number,
            default: 0
        }
    }, { _id: false }),
    repayment_sources: [{
        source: {
            type: String,
            required: true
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
        priority: {
            type: Number,
            default: 1
        },
        source_type: {
            type: String,
            enum: ['business', 'personal'],
            required: true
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

module.exports = mongoose.model('loan', LoanSchema); 