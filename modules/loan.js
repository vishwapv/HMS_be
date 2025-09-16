const Loan = require('../models/Loan');

// Create new loan
exports.create = (body) => {
    return new Promise((resolve, reject) => {
        const newLoan = new Loan({
            ...body,
            remaining_amount: body.amount
        });
        newLoan.save()
            .then(loan => resolve(loan))
            .catch(err => reject(err));
    });
};

// Calculate monthly interest
exports.calculateInterest = (principal, rate, frequency) => {
    const periodicRates = {
        daily: rate / 365,
        weekly: rate / 52,
        monthly: rate / 12,
        yearly: rate
    };

    return (principal * periodicRates[frequency]) / 100;
};

// Add repayment source
exports.addRepaymentSource = (id, user_id, sourceData) => {
    return new Promise((resolve, reject) => {
        Loan.findOne({ _id: id, user_id: user_id })
            .then(loan => {
                if (!loan) {
                    reject({ error: 'Loan not found' });
                    return;
                }

                // Set priority based on source type and existing sources
                if (sourceData.source_type === 'business') {
                    sourceData.priority = 1; // Business sources get top priority
                } else {
                    sourceData.priority = loan.repayment_sources.length + 1;
                }

                loan.repayment_sources.push(sourceData);
                loan.save()
                    .then(updatedLoan => resolve(updatedLoan))
                    .catch(err => reject(err));
            })
            .catch(err => reject(err));
    });
};

// Calculate repayment plan with business income prioritization
exports.calculateRepaymentPlan = (id, user_id) => {
    return new Promise((resolve, reject) => {
        Loan.findOne({ _id: id, user_id: user_id })
            .then(loan => {
                if (!loan) {
                    reject({ error: 'Loan not found' });
                    return;
                }

                // Calculate total monthly income from each source type
                const monthlyIncome = {
                    business: 0,
                    personal: 0
                };

                loan.repayment_sources.forEach(source => {
                    const monthlyAmount = source.amount * {
                        daily: 30,
                        weekly: 4,
                        monthly: 1,
                        yearly: 1 / 12
                    }[source.frequency];

                    monthlyIncome[source.source_type] += monthlyAmount;
                });

                const monthlyInterest = exports.calculateInterest(loan.remaining_amount, loan.interest_rate, 'monthly');
                const requiredMonthlyPayment = loan.monthly_payment;

                // Determine repayment allocation
                let repaymentAllocation = {
                    business: 0,
                    personal: 0
                };

                if (loan.type === 'business' && loan.repayment_strategy.primary_source === 'business') {
                    // Try business income first
                    if (monthlyIncome.business >= requiredMonthlyPayment) {
                        repaymentAllocation.business = requiredMonthlyPayment;
                    } else if (loan.repayment_strategy.auto_switch_to_personal) {
                        // Use all available business income and supplement with personal income
                        repaymentAllocation.business = monthlyIncome.business;
                        repaymentAllocation.personal = Math.min(
                            requiredMonthlyPayment - monthlyIncome.business,
                            monthlyIncome.personal
                        );
                    }
                }

                const plan = {
                    loan_details: {
                        type: loan.type,
                        remaining_amount: loan.remaining_amount,
                        monthly_payment: requiredMonthlyPayment,
                        interest_rate: loan.interest_rate
                    },
                    monthly_interest: monthlyInterest,
                    income_sources: {
                        business: {
                            total: monthlyIncome.business,
                            sources: loan.repayment_sources.filter(s => s.source_type === 'business')
                        },
                        personal: {
                            total: monthlyIncome.personal,
                            sources: loan.repayment_sources.filter(s => s.source_type === 'personal')
                        }
                    },
                    repayment_allocation: repaymentAllocation,
                    total_monthly_available: monthlyIncome.business + monthlyIncome.personal,
                    monthly_deficit: requiredMonthlyPayment - (repaymentAllocation.business + repaymentAllocation.personal),
                    estimated_payoff_months: Math.ceil(loan.remaining_amount / (repaymentAllocation.business + repaymentAllocation.personal - monthlyInterest)),
                    suggestions: []
                };

                // Add suggestions based on the analysis
                if (plan.monthly_deficit > 0) {
                    if (monthlyIncome.business < requiredMonthlyPayment) {
                        plan.suggestions.push({
                            type: 'business_income',
                            message: `Business income (₹${monthlyIncome.business}) is insufficient for loan payment (₹${requiredMonthlyPayment}). Consider increasing business revenue or optimizing operations.`
                        });
                    }
                    if (monthlyIncome.personal < plan.monthly_deficit) {
                        plan.suggestions.push({
                            type: 'personal_income',
                            message: `Additional personal income of ₹${plan.monthly_deficit} needed to cover the monthly deficit.`
                        });
                    }
                }

                resolve(plan);
            })
            .catch(err => reject(err));
    });
};

// Update loan repayment strategy
exports.updateRepaymentStrategy = (id, user_id, strategyData) => {
    return new Promise((resolve, reject) => {
        Loan.findOneAndUpdate(
            { _id: id, user_id: user_id },
            {
                $set: {
                    'repayment_strategy': strategyData,
                    updated_at: new Date()
                }
            },
            { new: true }
        )
            .then(loan => {
                if (!loan) {
                    reject({ error: 'Loan not found' });
                } else {
                    resolve(loan);
                }
            })
            .catch(err => reject(err));
    });
};

// Get all loans
exports.getAll = (userId, filters = {}) => {
    return new Promise((resolve, reject) => {
        let query = { user_id: userId, is_active: 1 };

        if (filters.type) {
            query.type = filters.type;
        }

        if (filters.startDate && filters.endDate) {
            query.start_date = {
                $gte: new Date(filters.startDate),
                $lte: new Date(filters.endDate)
            };
        }

        Loan.find(query)
            .sort({ start_date: -1 })
            .then(loans => resolve(loans))
            .catch(err => reject(err));
    });
};

// Get loan by ID
exports.getById = (id, user_id) => {
    return new Promise((resolve, reject) => {
        Loan.findOne({ _id: id, user_id: user_id })
            .then(loan => {
                if (!loan) {
                    reject({ error: 'Loan not found' });
                } else {
                    resolve(loan);
                }
            })
            .catch(err => reject(err));
    });
};

// Update loan
exports.update = (id, body) => {
    return new Promise((resolve, reject) => {
        body.updated_at = new Date();
        Loan.findByIdAndUpdate(id, body, { new: true })
            .then(loan => {
                if (!loan) {
                    reject({ error: 'Loan not found' });
                } else {
                    resolve(loan);
                }
            })
            .catch(err => reject(err));
    });
};

// Delete loan (soft delete)
exports.delete = (id) => {
    return new Promise((resolve, reject) => {
        Loan.findByIdAndUpdate(id, { is_active: 0 }, { new: true })
            .then(loan => {
                if (!loan) {
                    reject({ error: 'Loan not found' });
                } else {
                    resolve(loan);
                }
            })
            .catch(err => reject(err));
    });
};

// Get loan summary
exports.getSummary = (userId) => {
    return new Promise((resolve, reject) => {
        Loan.aggregate([
            {
                $match: {
                    user_id: userId,
                    is_active: 1
                }
            },
            {
                $group: {
                    _id: '$type',
                    totalAmount: { $sum: '$amount' },
                    totalRemaining: { $sum: '$remaining_amount' },
                    totalInterest: { $sum: { $multiply: ['$amount', { $divide: ['$interest_rate', 100] }] } },
                    monthlyPayment: { $sum: '$monthly_payment' },
                    count: { $sum: 1 }
                }
            }
        ])
            .then(result => {
                const summary = {
                    total: {
                        amount: 0,
                        remaining: 0,
                        interest: 0,
                        monthlyPayment: 0
                    },
                    byType: {}
                };

                result.forEach(item => {
                    summary.total.amount += item.totalAmount;
                    summary.total.remaining += item.totalRemaining;
                    summary.total.interest += item.totalInterest;
                    summary.total.monthlyPayment += item.monthlyPayment;

                    summary.byType[item._id] = {
                        amount: item.totalAmount,
                        remaining: item.totalRemaining,
                        interest: item.totalInterest,
                        monthlyPayment: item.monthlyPayment,
                        count: item.count
                    };
                });

                resolve(summary);
            })
            .catch(err => reject(err));
    });
};

// Get loan payment schedule
exports.getPaymentSchedule = (loanId) => {
    return new Promise((resolve, reject) => {
        Loan.findById(loanId)
            .then(loan => {
                if (!loan) {
                    reject({ error: 'Loan not found' });
                    return;
                }

                const schedule = [];
                const startDate = new Date(loan.start_date);
                const endDate = new Date(loan.end_date);
                const months = (endDate.getFullYear() - startDate.getFullYear()) * 12 +
                    (endDate.getMonth() - startDate.getMonth());

                let remainingAmount = loan.amount;
                const monthlyInterest = loan.interest_rate / 12 / 100;
                const monthlyPayment = loan.monthly_payment;

                for (let i = 0; i < months; i++) {
                    const interestPayment = remainingAmount * monthlyInterest;
                    const principalPayment = monthlyPayment - interestPayment;
                    remainingAmount -= principalPayment;

                    schedule.push({
                        month: i + 1,
                        date: new Date(startDate.getFullYear(), startDate.getMonth() + i, startDate.getDate()),
                        payment: monthlyPayment,
                        principal: principalPayment,
                        interest: interestPayment,
                        remaining: Math.max(0, remainingAmount)
                    });
                }

                resolve(schedule);
            })
            .catch(err => reject(err));
    });
}; 