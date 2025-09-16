const Income = require('../models/Income');

// Create new income
exports.create = (body) => {
    return new Promise((resolve, reject) => {
        const newIncome = new Income(body);
        newIncome.save()
            .then(income => resolve(income))
            .catch(err => reject(err));
    });
};

// Get all incomes for a user with filters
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

        // Add frequency filter if provided
        if (filters.frequency) {
            query.frequency = filters.frequency;
        }

        Income.find(query)
            .sort({ date: -1 })
            .then(incomes => resolve(incomes))
            .catch(err => reject(err));
    });
};

// Get income by ID
exports.getById = (id, user_id) => {
    return new Promise((resolve, reject) => {
        Income.findOne({ _id: id, user_id: user_id })
            .then(income => {
                if (!income) {
                    reject({ error: 'Income not found' });
                } else {
                    resolve(income);
                }
            })
            .catch(err => reject(err));
    });
};

// Update income
exports.update = (id, body) => {
    return new Promise((resolve, reject) => {
        body.updated_at = new Date();
        Income.findByIdAndUpdate(id, body, { new: true })
            .then(income => {
                if (!income) {
                    reject({ error: 'Income not found' });
                } else {
                    resolve(income);
                }
            })
            .catch(err => reject(err));
    });
};

// Delete income (soft delete)
exports.delete = (id) => {
    return new Promise((resolve, reject) => {
        Income.findByIdAndUpdate(id, { is_active: 0 }, { new: true })
            .then(income => {
                if (!income) {
                    reject({ error: 'Income not found' });
                } else {
                    resolve(income);
                }
            })
            .catch(err => reject(err));
    });
};

// Get income summary by period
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

        Income.aggregate([
            {
                $match: {
                    user_id: userId,
                    is_active: 1,
                    date: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            }
        ])
            .then(result => {
                resolve(result[0] || { total: 0, count: 0 });
            })
            .catch(err => reject(err));
    });
}; 