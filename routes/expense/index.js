const express = require('express');
const verifyToken = require('../../verifyToken/index');
const ExpenseController = require('../../modules/expense');

module.exports = function (passport) {
    const router = express.Router();
    router.use('*', verifyToken);

    // Create new expense
    router.post('/', (req, res) => {
        const body = { ...req.body, user_id: req.decodedBody.user_id };
        ExpenseController.create(body)
            .then(result => {
                res.status(200).json({
                    message: 'Expense created successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get all expenses with filters
    router.get('/', (req, res) => {
        const filters = {
            start_date: req.query.start_date,
            end_date: req.query.end_date,
            category: req.query.category,
            frequency: req.query.frequency
        };

        ExpenseController.getAll(req.decodedBody.user_id, filters)
            .then(result => {
                res.status(200).json({
                    message: 'Expenses fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get expense by ID
    router.get('/:id', (req, res) => {
        ExpenseController.getById(req.params.id, req.decodedBody.user_id)
            .then(result => {
                res.status(200).json({
                    message: 'Expense fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Update expense
    router.put('/:id', (req, res) => {
        ExpenseController.update(req.params.id, req.body)
            .then(result => {
                res.status(200).json({
                    message: 'Expense updated successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Delete expense
    router.delete('/:id', (req, res) => {
        ExpenseController.delete(req.params.id)
            .then(result => {
                res.status(200).json({
                    message: 'Expense deleted successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get expense summary
    router.get('/summary', (req, res) => {
        const period = req.query.period || 'monthly';
        ExpenseController.getSummary(req.decodedBody.user_id, period)
            .then(result => {
                res.status(200).json({
                    message: 'Expense summary fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get remaining amount after expenses
    router.get('/remaining', (req, res) => {
        const period = req.query.period || 'monthly';
        ExpenseController.getRemainingAmount(req.decodedBody.user_id, period)
            .then(result => {
                res.status(200).json({
                    message: 'Remaining amount fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    return router;
}; 