const Expense = require('../models/Expense');

// Create new expense
exports.create = (body) => {
    return new Promise((resolve, reject) => {
        const newExpense = new Expense(body);
        newExpense.save()
            .then(expense => resolve(expense))
            .catch(err => reject(err));
    });
};

// Get all expenses for a user with filters
exports.getAll = (userId, filters = {}) => {
    return new Promise((resolve, reject) => {
        let query = { user_id: userId, is_active: 1 };

        // Add date range filter if provided
        if (filters.startDate && filters.endDate) {
            query.date = {
                $gte: new Date(filters.startDate),
                $lte: new Date(filters.endDate)
            };
        }

        // Add category filter if provided
        if (filters.category) {
            query.category = filters.category;
        }

        // Add frequency filter if provided
        if (filters.frequency) {
            query.frequency = filters.frequency;
        }

        Expense.find(query)
            .sort({ date: -1 })
            .then(expenses => resolve(expenses))
            .catch(err => reject(err));
    });
};

// Get expense by ID
exports.getById = (id, user_id) => {
    return new Promise((resolve, reject) => {
        Expense.findOne({ _id: id, user_id: user_id })
            .then(expense => {
                if (!expense) {
                    reject({ error: 'Expense not found' });
                } else {
                    resolve(expense);
                }
            })
            .catch(err => reject(err));
    });
};

// Update expense
exports.update = (id, body) => {
    return new Promise((resolve, reject) => {
        body.updated_at = new Date();
        Expense.findByIdAndUpdate(id, body, { new: true })
            .then(expense => {
                if (!expense) {
                    reject({ error: 'Expense not found' });
                } else {
                    resolve(expense);
                }
            })
            .catch(err => reject(err));
    });
};

// Delete expense (soft delete)
exports.delete = (id) => {
    return new Promise((resolve, reject) => {
        Expense.findByIdAndUpdate(id, { is_active: 0 }, { new: true })
            .then(expense => {
                if (!expense) {
                    reject({ error: 'Expense not found' });
                } else {
                    resolve(expense);
                }
            })
            .catch(err => reject(err));
    });
};

// Get expense summary by period
exports.getSummary = (userId, period) => {
    return new Promise((resolve, reject) => {
        const now = new Date();
        let startDate;

        switch (period) {
            case 'daily':
                startDate = new Date(now.setHours(0, 0, 0, 0));
                break;
            case 'weekly':
                startDate = new Date(now.setDate(now.getDate() - now.getDay()));
                break;
            case 'monthly':
                startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                break;
            case 'yearly':
                startDate = new Date(now.getFullYear(), 0, 1);
                break;
            default:
                startDate = new Date(now.setHours(0, 0, 0, 0));
        }

        Expense.aggregate([
            {
                $match: {
                    user_id: userId,
                    is_active: 1,
                    date: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: '$category',
                    total: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            }
        ])
            .then(result => {
                const summary = {
                    total: 0,
                    byCategory: {}
                };

                result.forEach(item => {
                    summary.total += item.total;
                    summary.byCategory[item._id] = {
                        total: item.total,
                        count: item.count
                    };
                });

                resolve(summary);
            })
            .catch(err => reject(err));
    });
};

// Get remaining amount after expenses
exports.getRemainingAmount = (userId, period) => {
    return new Promise((resolve, reject) => {
        const Income = require('../models/Income');

        Promise.all([
            Income.aggregate([
                {
                    $match: {
                        user_id: userId,
                        is_active: 1,
                        date: { $gte: new Date(period.startDate) }
                    }
                },
                {
                    $group: {
                        _id: null,
                        total: { $sum: '$amount' }
                    }
                }
            ]),
            this.getSummary(userId, period)
        ])
            .then(([incomeResult, expenseResult]) => {
                const totalIncome = incomeResult[0]?.total || 0;
                const totalExpenses = expenseResult.total || 0;

                resolve({
                    totalIncome,
                    totalExpenses,
                    remainingAmount: totalIncome - totalExpenses
                });
            })
            .catch(err => reject(err));
    });
}; 