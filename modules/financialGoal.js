const FinancialGoal = require('../models/FinancialGoal');

// Create new financial goal
exports.create = (body) => {
    return new Promise((resolve, reject) => {
        const newGoal = new FinancialGoal(body);
        newGoal.save()
            .then(goal => resolve(goal))
            .catch(err => reject(err));
    });
};

// Get all financial goals for a user with filters
exports.getAll = (userId, filters = {}) => {
    return new Promise((resolve, reject) => {
        let query = { user_id: userId, is_active: 1 };

        // Add type filter if provided
        if (filters.type) {
            query.type = filters.type;
        }

        // Add achievement status filter if provided
        if (filters.is_achieved !== undefined) {
            query.is_achieved = filters.is_achieved;
        }

        // Add date range filter if provided
        if (filters.startDate && filters.endDate) {
            query.end_date = {
                $gte: new Date(filters.startDate),
                $lte: new Date(filters.endDate)
            };
        }

        FinancialGoal.find(query)
            .sort({ end_date: 1 })
            .then(goals => resolve(goals))
            .catch(err => reject(err));
    });
};

// Get financial goal by ID
exports.getById = (id, user_id) => {
    return new Promise((resolve, reject) => {
        FinancialGoal.findOne({ _id: id, user_id: user_id })
            .then(goal => {
                if (!goal) {
                    reject({ error: 'Financial goal not found' });
                } else {
                    resolve(goal);
                }
            })
            .catch(err => reject(err));
    });
};

// Update financial goal
exports.update = (id, body) => {
    return new Promise((resolve, reject) => {
        body.updated_at = new Date();
        FinancialGoal.findByIdAndUpdate(id, body, { new: true })
            .then(goal => {
                if (!goal) {
                    reject({ error: 'Financial goal not found' });
                } else {
                    resolve(goal);
                }
            })
            .catch(err => reject(err));
    });
};

// Delete financial goal (soft delete)
exports.delete = (id) => {
    return new Promise((resolve, reject) => {
        FinancialGoal.findByIdAndUpdate(id, { is_active: 0 }, { new: true })
            .then(goal => {
                if (!goal) {
                    reject({ error: 'Financial goal not found' });
                } else {
                    resolve(goal);
                }
            })
            .catch(err => reject(err));
    });
};

// Update goal progress
exports.updateProgress = (id, amount) => {
    return new Promise((resolve, reject) => {
        FinancialGoal.findById(id)
            .then(goal => {
                if (!goal) {
                    reject({ error: 'Financial goal not found' });
                    return;
                }

                const newAmount = goal.current_amount + amount;
                const isAchieved = newAmount >= goal.target_amount;

                goal.current_amount = newAmount;
                goal.is_achieved = isAchieved;
                goal.updated_at = new Date();

                goal.save()
                    .then(updatedGoal => resolve(updatedGoal))
                    .catch(err => reject(err));
            })
            .catch(err => reject(err));
    });
};

// Get goals summary
exports.getSummary = (userId) => {
    return new Promise((resolve, reject) => {
        FinancialGoal.aggregate([
            {
                $match: {
                    user_id: userId,
                    is_active: 1
                }
            },
            {
                $group: {
                    _id: {
                        type: '$type',
                        is_achieved: '$is_achieved'
                    },
                    total: { $sum: '$target_amount' },
                    current: { $sum: '$current_amount' },
                    count: { $sum: 1 }
                }
            }
        ])
            .then(result => {
                const summary = {
                    total: {
                        target: 0,
                        current: 0,
                        count: 0
                    },
                    byType: {},
                    byStatus: {
                        achieved: {
                            target: 0,
                            current: 0,
                            count: 0
                        },
                        inProgress: {
                            target: 0,
                            current: 0,
                            count: 0
                        }
                    }
                };

                result.forEach(item => {
                    const type = item._id.type;
                    const isAchieved = item._id.is_achieved;

                    // Update totals
                    summary.total.target += item.total;
                    summary.total.current += item.current;
                    summary.total.count += item.count;

                    // Update by type
                    if (!summary.byType[type]) {
                        summary.byType[type] = {
                            target: 0,
                            current: 0,
                            count: 0
                        };
                    }
                    summary.byType[type].target += item.total;
                    summary.byType[type].current += item.current;
                    summary.byType[type].count += item.count;

                    // Update by status
                    const status = isAchieved ? 'achieved' : 'inProgress';
                    summary.byStatus[status].target += item.total;
                    summary.byStatus[status].current += item.current;
                    summary.byStatus[status].count += item.count;
                });

                // Calculate progress percentages
                summary.total.progress = (summary.total.current / summary.total.target) * 100;
                Object.keys(summary.byType).forEach(type => {
                    summary.byType[type].progress = (summary.byType[type].current / summary.byType[type].target) * 100;
                });

                resolve(summary);
            })
            .catch(err => reject(err));
    });
};

// Get upcoming goals
exports.getUpcomingGoals = (userId, days = 30) => {
    return new Promise((resolve, reject) => {
        const now = new Date();
        const futureDate = new Date(now);
        futureDate.setDate(now.getDate() + days);

        FinancialGoal.find({
            user_id: userId,
            is_active: 1,
            is_achieved: false,
            end_date: {
                $gte: now,
                $lte: futureDate
            }
        })
            .sort({ end_date: 1 })
            .then(goals => resolve(goals))
            .catch(err => reject(err));
    });
}; 