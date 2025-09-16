const Debt = require('../models/Debt');
const Income = require('../models/Income');

// Create new debt
exports.create = (body) => {
    return new Promise((resolve, reject) => {
        const newDebt = new Debt({
            ...body,
            remaining_amount: body.amount
        });
        newDebt.save()
            .then(debt => resolve(debt))
            .catch(err => reject(err));
    });
};

// Get all debts for a user with filters
exports.getAll = (userId, filters = {}) => {
    return new Promise((resolve, reject) => {
        let query = { user_id: userId, is_active: 1 };

        // Add type filter if provided
        if (filters.type) {
            query.type = filters.type;
        }

        // Add due date range filter if provided
        if (filters.startDate && filters.endDate) {
            query.due_date = {
                $gte: new Date(filters.startDate),
                $lte: new Date(filters.endDate)
            };
        }

        Debt.find(query)
            .sort({ due_date: 1 })
            .then(debts => resolve(debts))
            .catch(err => reject(err));
    });
};

// Get debt by ID
exports.getById = (id, user_id) => {
    return new Promise((resolve, reject) => {
        Debt.findOne({ _id: id, user_id: user_id })
            .then(debt => {
                if (!debt) {
                    reject({ error: 'Debt not found' });
                } else {
                    resolve(debt);
                }
            })
            .catch(err => reject(err));
    });
};

// Update debt
exports.update = (id, body) => {
    return new Promise((resolve, reject) => {
        body.updated_at = new Date();
        Debt.findByIdAndUpdate(id, body, { new: true })
            .then(debt => {
                if (!debt) {
                    reject({ error: 'Debt not found' });
                } else {
                    resolve(debt);
                }
            })
            .catch(err => reject(err));
    });
};

// Delete debt (soft delete)
exports.delete = (id) => {
    return new Promise((resolve, reject) => {
        Debt.findByIdAndUpdate(id, { is_active: 0 }, { new: true })
            .then(debt => {
                if (!debt) {
                    reject({ error: 'Debt not found' });
                } else {
                    resolve(debt);
                }
            })
            .catch(err => reject(err));
    });
};

// Mark debt as paid
exports.markAsPaid = (id) => {
    return new Promise((resolve, reject) => {
        Debt.findByIdAndUpdate(id, { is_paid: true, updated_at: new Date() }, { new: true })
            .then(debt => {
                if (!debt) {
                    reject({ error: 'Debt not found' });
                } else {
                    resolve(debt);
                }
            })
            .catch(err => reject(err));
    });
};

// Get debt summary
exports.getSummary = (userId) => {
    return new Promise((resolve, reject) => {
        Debt.aggregate([
            {
                $match: {
                    user_id: userId,
                    is_active: 1
                }
            },
            {
                $group: {
                    _id: '$is_paid',
                    total: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            }
        ])
            .then(result => {
                const summary = {
                    total: 0,
                    paid: {
                        total: 0,
                        count: 0
                    },
                    unpaid: {
                        total: 0,
                        count: 0
                    }
                };

                result.forEach(item => {
                    summary.total += item.total;
                    if (item._id) {
                        summary.paid.total = item.total;
                        summary.paid.count = item.count;
                    } else {
                        summary.unpaid.total = item.total;
                        summary.unpaid.count = item.count;
                    }
                });

                resolve(summary);
            })
            .catch(err => reject(err));
    });
};

// Get upcoming debts
exports.getUpcomingDebts = (userId, days = 30) => {
    return new Promise((resolve, reject) => {
        const now = new Date();
        const futureDate = new Date(now);
        futureDate.setDate(now.getDate() + days);

        Debt.find({
            user_id: userId,
            is_active: 1,
            is_paid: false,
            due_date: {
                $gte: now,
                $lte: futureDate
            }
        })
            .sort({ due_date: 1 })
            .then(debts => resolve(debts))
            .catch(err => reject(err));
    });
};

// Calculate interest for a specific period
exports.calculateInterest = (principal, rate, frequency) => {
    const periodicRates = {
        daily: rate / 365,
        weekly: rate / 52,
        monthly: rate / 12,
        yearly: rate
    };

    return (principal * periodicRates[frequency]) / 100;
};

// Get interest breakdown
exports.getInterestBreakdown = (id, user_id) => {
    return new Promise((resolve, reject) => {
        Debt.findOne({ _id: id, user_id: user_id })
            .then(debt => {
                if (!debt) {
                    reject({ error: 'Debt not found' });
                    return;
                }

                const remainingAmount = debt.remaining_amount;
                const interestRate = debt.interest_rate;

                const breakdown = {
                    principal: remainingAmount,
                    interest_rate: interestRate,
                    interest: {
                        daily: exports.calculateInterest(remainingAmount, interestRate, 'daily'),
                        weekly: exports.calculateInterest(remainingAmount, interestRate, 'weekly'),
                        monthly: exports.calculateInterest(remainingAmount, interestRate, 'monthly'),
                        yearly: exports.calculateInterest(remainingAmount, interestRate, 'yearly')
                    },
                    total_with_interest: {
                        daily: remainingAmount + exports.calculateInterest(remainingAmount, interestRate, 'daily'),
                        weekly: remainingAmount + exports.calculateInterest(remainingAmount, interestRate, 'weekly'),
                        monthly: remainingAmount + exports.calculateInterest(remainingAmount, interestRate, 'monthly'),
                        yearly: remainingAmount + exports.calculateInterest(remainingAmount, interestRate, 'yearly')
                    }
                };

                resolve(breakdown);
            })
            .catch(err => reject(err));
    });
};

// Add repayment source
exports.addRepaymentSource = (id, user_id, sourceData) => {
    return new Promise((resolve, reject) => {
        Debt.findOne({ _id: id, user_id: user_id })
            .then(debt => {
                if (!debt) {
                    reject({ error: 'Debt not found' });
                    return;
                }

                // Set priority based on source type and existing sources
                if (sourceData.source_type === 'business' && debt.type === 'business') {
                    sourceData.priority = 1; // Business sources get top priority for business debts
                } else {
                    sourceData.priority = debt.repayment_sources.length + 1;
                }

                debt.repayment_sources.push(sourceData);
                debt.save()
                    .then(updatedDebt => resolve(updatedDebt))
                    .catch(err => reject(err));
            })
            .catch(err => reject(err));
    });
};

// Update business income
exports.updateBusinessIncome = (id, user_id, actualIncome) => {
    return new Promise((resolve, reject) => {
        Debt.findOneAndUpdate(
            { _id: id, user_id: user_id },
            {
                $set: {
                    'business_details.actual_monthly_income': actualIncome,
                    updated_at: new Date()
                }
            },
            { new: true }
        )
            .then(debt => {
                if (!debt) {
                    reject({ error: 'Debt not found' });
                } else {
                    resolve(debt);
                }
            })
            .catch(err => reject(err));
    });
};

// Calculate repayment plan with business income prioritization
exports.calculateRepaymentPlan = (id, user_id) => {
    return new Promise((resolve, reject) => {
        let debtData;
        let allIncomes;

        // First get the debt details
        Debt.findOne({ _id: id, user_id: user_id })
            .then(debt => {
                if (!debt) {
                    reject({ error: 'Debt not found' });
                    return;
                }
                debtData = debt;

                // Then get all active income sources
                return Income.find({ user_id: user_id, is_active: 1 });
            })
            .then(incomes => {
                allIncomes = incomes;

                // Calculate available income and allocations
                const incomeMap = incomes.reduce((map, income) => {
                    map[income._id.toString()] = income;
                    return map;
                }, {});

                const monthlyIncome = {
                    allocated: 0,
                    available: 0,
                    sources: []
                };

                // Calculate total available monthly income
                incomes.forEach(income => {
                    const monthlyAmount = income.amount * {
                        daily: 30,
                        weekly: 4,
                        monthly: 1,
                        yearly: 1 / 12
                    }[income.frequency];

                    monthlyIncome.available += monthlyAmount;
                    monthlyIncome.sources.push({
                        income_id: income._id,
                        source: income.source,
                        monthly_amount: monthlyAmount,
                        frequency: income.frequency,
                        original_amount: income.amount,
                        allocated_amount: 0,
                        allocated_percentage: 0
                    });
                });

                // Calculate allocations
                const allocations = debtData.income_allocations
                    .sort((a, b) => a.priority - b.priority)
                    .map(allocation => {
                        const income = incomeMap[allocation.income_id.toString()];
                        if (!income) return null;

                        const monthlyAmount = income.amount * {
                            daily: 30,
                            weekly: 4,
                            monthly: 1,
                            yearly: 1 / 12
                        }[income.frequency];

                        const sourceIndex = monthlyIncome.sources.findIndex(
                            s => s.income_id.toString() === income._id.toString()
                        );

                        if (sourceIndex !== -1) {
                            monthlyIncome.sources[sourceIndex].allocated_amount = allocation.allocation_amount;
                            monthlyIncome.sources[sourceIndex].allocated_percentage = allocation.allocation_percentage;
                        }

                        monthlyIncome.allocated += allocation.allocation_amount;

                        return {
                            income_id: income._id,
                            source: income.source,
                            monthly_amount: monthlyAmount,
                            allocated_amount: allocation.allocation_amount,
                            allocated_percentage: allocation.allocation_percentage,
                            priority: allocation.priority
                        };
                    })
                    .filter(a => a !== null);

                const monthlyInterest = exports.calculateInterest(debtData.remaining_amount, debtData.interest_rate, 'monthly');
                const requiredMonthlyPayment = debtData.monthly_payment;
                const totalAllocated = monthlyIncome.allocated;

                const monthsToPayoff = totalAllocated > monthlyInterest ?
                    Math.ceil(debtData.remaining_amount / (totalAllocated - monthlyInterest)) :
                    Infinity;

                const plan = {
                    debt_details: {
                        type: debtData.type,
                        remaining_amount: debtData.remaining_amount,
                        monthly_payment: requiredMonthlyPayment,
                        interest_rate: debtData.interest_rate
                    },
                    monthly_interest: monthlyInterest,
                    income_summary: {
                        total_available: monthlyIncome.available,
                        total_allocated: monthlyIncome.allocated,
                        unallocated: monthlyIncome.available - monthlyIncome.allocated
                    },
                    income_sources: monthlyIncome.sources,
                    current_allocations: allocations,
                    monthly_deficit: Math.max(0, requiredMonthlyPayment - totalAllocated),
                    estimated_payoff_months: monthsToPayoff,
                    payment_schedule: {
                        monthly_payment: totalAllocated,
                        total_interest: monthlyInterest * monthsToPayoff,
                        total_payment: debtData.remaining_amount + (monthlyInterest * monthsToPayoff),
                        completion_date: monthsToPayoff !== Infinity ?
                            new Date(Date.now() + (monthsToPayoff * 30 * 24 * 60 * 60 * 1000)) :
                            null
                    },
                    suggestions: []
                };

                // Add suggestions based on the analysis
                if (plan.monthly_deficit > 0) {
                    plan.suggestions.push({
                        type: 'allocation_needed',
                        message: `Need to allocate ₹${plan.monthly_deficit} more from your monthly income to meet the required payment of ₹${requiredMonthlyPayment}.`,
                        unallocated_amount: monthlyIncome.available - monthlyIncome.allocated
                    });

                    // Suggest specific allocations from unallocated income
                    const unallocatedSources = monthlyIncome.sources
                        .filter(s => s.allocated_amount === 0)
                        .sort((a, b) => b.monthly_amount - a.monthly_amount);

                    if (unallocatedSources.length > 0) {
                        plan.suggestions.push({
                            type: 'available_sources',
                            message: 'You have the following unallocated income sources:',
                            sources: unallocatedSources.map(s => ({
                                source: s.source,
                                monthly_amount: s.monthly_amount,
                                suggested_allocation: Math.min(s.monthly_amount, plan.monthly_deficit)
                            }))
                        });
                    }
                } else if (totalAllocated > requiredMonthlyPayment * 1.5) {
                    plan.suggestions.push({
                        type: 'extra_payment',
                        message: `You have allocated ₹${totalAllocated - requiredMonthlyPayment} more than required. This will help you pay off the debt faster.`,
                        estimated_savings: {
                            time_saved: monthsToPayoff,
                            interest_saved: monthlyInterest * monthsToPayoff
                        }
                    });
                }

                resolve(plan);
            })
            .catch(err => reject(err));
    });
};

// Update repayment strategy
exports.updateRepaymentStrategy = (id, user_id, strategyData) => {
    return new Promise((resolve, reject) => {
        Debt.findOneAndUpdate(
            { _id: id, user_id: user_id },
            {
                $set: {
                    'repayment_strategy': strategyData,
                    updated_at: new Date()
                }
            },
            { new: true }
        )
            .then(debt => {
                if (!debt) {
                    reject({ error: 'Debt not found' });
                } else {
                    resolve(debt);
                }
            })
            .catch(err => reject(err));
    });
};

// Add or update income allocation
exports.updateIncomeAllocation = (id, user_id, allocations) => {
    return new Promise((resolve, reject) => {
        // First validate that all income sources exist and belong to the user
        const incomeIds = allocations.map(a => a.income_id);

        Income.find({
            _id: { $in: incomeIds },
            user_id: user_id,
            is_active: 1
        })
            .then(incomes => {
                if (incomes.length !== incomeIds.length) {
                    reject({ error: 'One or more income sources not found or inactive' });
                    return;
                }

                // Create a map of income details for quick lookup
                const incomeMap = incomes.reduce((map, income) => {
                    map[income._id.toString()] = income;
                    return map;
                }, {});

                // Validate and process allocations
                const processedAllocations = allocations.map((allocation, index) => {
                    const income = incomeMap[allocation.income_id.toString()];
                    const monthlyIncome = income.amount * {
                        daily: 30,
                        weekly: 4,
                        monthly: 1,
                        yearly: 1 / 12
                    }[income.frequency];

                    let allocationAmount;
                    if (allocation.allocation_percentage) {
                        allocationAmount = (monthlyIncome * allocation.allocation_percentage) / 100;
                    } else if (allocation.allocation_amount) {
                        allocationAmount = allocation.allocation_amount;
                        allocation.allocation_percentage = (allocationAmount / monthlyIncome) * 100;
                    }

                    return {
                        income_id: income._id,
                        allocation_percentage: allocation.allocation_percentage,
                        allocation_amount: allocationAmount,
                        priority: allocation.priority || index + 1
                    };
                });

                // Update the debt with new allocations
                return Debt.findOneAndUpdate(
                    { _id: id, user_id: user_id },
                    {
                        $set: {
                            income_allocations: processedAllocations,
                            updated_at: new Date()
                        }
                    },
                    { new: true }
                );
            })
            .then(debt => {
                if (!debt) {
                    reject({ error: 'Debt not found' });
                } else {
                    resolve(debt);
                }
            })
            .catch(err => reject(err));
    });
}; 