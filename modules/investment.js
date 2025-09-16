const Investment = require('../models/Investment');

// Create new investment
exports.create = (body) => {
    return new Promise((resolve, reject) => {
        const newInvestment = new Investment(body);
        newInvestment.save()
            .then(investment => resolve(investment))
            .catch(err => reject(err));
    });
};

// Get all investments for a user with filters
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

        // Add type filter if provided
        if (filters.type) {
            query.type = filters.type;
        }

        // Add frequency filter if provided
        if (filters.frequency) {
            query.frequency = filters.frequency;
        }

        Investment.find(query)
            .sort({ date: -1 })
            .then(investments => resolve(investments))
            .catch(err => reject(err));
    });
};

// Get investment by ID
exports.getById = (id, user_id) => {
    return new Promise((resolve, reject) => {
        Investment.findOne({ _id: id, user_id: user_id })
            .then(investment => {
                if (!investment) {
                    reject({ error: 'Investment not found' });
                } else {
                    resolve(investment);
                }
            })
            .catch(err => reject(err));
    });
};

// Update investment
exports.update = (id, body) => {
    return new Promise((resolve, reject) => {
        body.updated_at = new Date();
        Investment.findByIdAndUpdate(id, body, { new: true })
            .then(investment => {
                if (!investment) {
                    reject({ error: 'Investment not found' });
                } else {
                    resolve(investment);
                }
            })
            .catch(err => reject(err));
    });
};

// Delete investment (soft delete)
exports.delete = (id) => {
    return new Promise((resolve, reject) => {
        Investment.findByIdAndUpdate(id, { is_active: 0 }, { new: true })
            .then(investment => {
                if (!investment) {
                    reject({ error: 'Investment not found' });
                } else {
                    resolve(investment);
                }
            })
            .catch(err => reject(err));
    });
};

// Get investment summary by period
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

        Investment.aggregate([
            {
                $match: {
                    user_id: userId,
                    is_active: 1,
                    date: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: '$type',
                    total: { $sum: '$amount' },
                    expectedReturn: { $sum: { $multiply: ['$amount', { $divide: ['$expected_return', 100] }] } },
                    count: { $sum: 1 }
                }
            }
        ])
            .then(result => {
                const summary = {
                    total: 0,
                    expectedReturn: 0,
                    byType: {}
                };

                result.forEach(item => {
                    summary.total += item.total;
                    summary.expectedReturn += item.expectedReturn;
                    summary.byType[item._id] = {
                        total: item.total,
                        expectedReturn: item.expectedReturn,
                        count: item.count
                    };
                });

                resolve(summary);
            })
            .catch(err => reject(err));
    });
};

// Get investment performance
exports.getPerformance = (userId) => {
    return new Promise((resolve, reject) => {
        Investment.aggregate([
            {
                $match: {
                    user_id: userId,
                    is_active: 1
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: '$date' },
                        month: { $month: '$date' }
                    },
                    total: { $sum: '$amount' },
                    expectedReturn: { $sum: { $multiply: ['$amount', { $divide: ['$expected_return', 100] }] } }
                }
            },
            {
                $sort: {
                    '_id.year': 1,
                    '_id.month': 1
                }
            }
        ])
            .then(result => {
                const performance = {
                    monthly: result.map(item => ({
                        period: `${item._id.year}-${item._id.month}`,
                        total: item.total,
                        expectedReturn: item.expectedReturn
                    })),
                    total: {
                        invested: result.reduce((sum, item) => sum + item.total, 0),
                        expectedReturn: result.reduce((sum, item) => sum + item.expectedReturn, 0)
                    }
                };
                resolve(performance);
            })
            .catch(err => reject(err));
    });
}; 