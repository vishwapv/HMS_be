const express = require('express');
const verifyToken = require('../../verifyToken/index');
const IncomeController = require('../../modules/income');

module.exports = function (passport) {
    const router = express.Router();
    router.use('*', verifyToken);

    // Create new income
    router.post('/', (req, res) => {
        const body = { ...req.body, user_id: req.decodedBody.user_id };
        IncomeController.create(body)
            .then(result => {
                res.status(200).json({
                    message: 'Income created successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get all incomes with filters
    router.get('/', (req, res) => {
        const filters = {
            start_date: req.query.start_date,
            end_date: req.query.end_date,
            frequency: req.query.frequency
        };

        IncomeController.getAll(req.decodedBody.user_id, filters)
            .then(result => {
                res.status(200).json({
                    message: 'Incomes fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get income by ID
    router.get('/:id', (req, res) => {
        IncomeController.getById(req.params.id, req.decodedBody.user_id)
            .then(result => {
                res.status(200).json({
                    message: 'Income fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Update income
    router.put('/:id', (req, res) => {
        IncomeController.update(req.params.id, req.body)
            .then(result => {
                res.status(200).json({
                    message: 'Income updated successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Delete income
    router.delete('/:id', (req, res) => {
        IncomeController.delete(req.params.id)
            .then(result => {
                res.status(200).json({
                    message: 'Income deleted successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get income summary
    router.get('/summary', (req, res) => {
        const period = req.query.period || 'monthly';
        IncomeController.getSummary(req.decodedBody.user_id, period)
            .then(result => {
                res.status(200).json({
                    message: 'Income summary fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    return router;
}; 