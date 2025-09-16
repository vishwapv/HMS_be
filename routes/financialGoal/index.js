const express = require('express');
const verifyToken = require('../../verifyToken/index');
const FinancialGoalController = require('../../modules/financialGoal');

module.exports = function (passport) {
    const router = express.Router();
    router.use('*', verifyToken);

    // Create new financial goal
    router.post('/', (req, res) => {
        const body = { ...req.body, user_id: req.decodedBody.user_id };
        FinancialGoalController.create(body)
            .then(result => {
                res.status(200).json({
                    message: 'Financial goal created successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get all financial goals with filters
    router.get('/', (req, res) => {
        const filters = {
            type: req.query.type,
            is_achieved: req.query.is_achieved,
            start_date: req.query.start_date,
            end_date: req.query.end_date
        };

        FinancialGoalController.getAll(req.decodedBody.user_id, filters)
            .then(result => {
                res.status(200).json({
                    message: 'Financial goals fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get financial goal by ID
    router.get('/:id', (req, res) => {
        FinancialGoalController.getById(req.params.id, req.decodedBody.user_id)
            .then(result => {
                res.status(200).json({
                    message: 'Financial goal fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Update financial goal
    router.put('/:id', (req, res) => {
        FinancialGoalController.update(req.params.id, req.body)
            .then(result => {
                res.status(200).json({
                    message: 'Financial goal updated successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Delete financial goal
    router.delete('/:id', (req, res) => {
        FinancialGoalController.delete(req.params.id)
            .then(result => {
                res.status(200).json({
                    message: 'Financial goal deleted successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Update goal progress
    router.put('/:id/progress', (req, res) => {
        const amount = parseFloat(req.body.amount);
        if (isNaN(amount)) {
            return res.status(400).json({ error: 'Invalid amount provided' });
        }

        FinancialGoalController.updateProgress(req.params.id, amount)
            .then(result => {
                res.status(200).json({
                    message: 'Goal progress updated successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get financial goals summary
    router.get('/summary', (req, res) => {
        FinancialGoalController.getSummary(req.decodedBody.user_id)
            .then(result => {
                res.status(200).json({
                    message: 'Financial goals summary fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get upcoming financial goals
    router.get('/upcoming', (req, res) => {
        const days = parseInt(req.query.days) || 30;
        FinancialGoalController.getUpcomingGoals(req.decodedBody.user_id, days)
            .then(result => {
                res.status(200).json({
                    message: 'Upcoming financial goals fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    return router;
}; 