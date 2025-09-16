const express = require('express');
const verifyToken = require('../../verifyToken/index');
const InvestmentController = require('../../modules/investment');

module.exports = function (passport) {
    const router = express.Router();
    router.use('*', verifyToken);

    // Create new investment
    router.post('/', (req, res) => {
        const body = { ...req.body, user_id: req.decodedBody.user_id };
        InvestmentController.create(body)
            .then(result => {
                res.status(200).json({
                    message: 'Investment created successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get all investments with filters
    router.get('/', (req, res) => {
        const filters = {
            start_date: req.query.start_date,
            end_date: req.query.end_date,
            type: req.query.type,
            frequency: req.query.frequency
        };

        InvestmentController.getAll(req.decodedBody.user_id, filters)
            .then(result => {
                res.status(200).json({
                    message: 'Investments fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get investment by ID
    router.get('/:id', (req, res) => {
        InvestmentController.getById(req.params.id, req.decodedBody.user_id)
            .then(result => {
                res.status(200).json({
                    message: 'Investment fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Update investment
    router.put('/:id', (req, res) => {
        InvestmentController.update(req.params.id, req.body)
            .then(result => {
                res.status(200).json({
                    message: 'Investment updated successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Delete investment
    router.delete('/:id', (req, res) => {
        InvestmentController.delete(req.params.id)
            .then(result => {
                res.status(200).json({
                    message: 'Investment deleted successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get investment summary
    router.get('/summary', (req, res) => {
        const period = req.query.period || 'monthly';
        InvestmentController.getSummary(req.decodedBody.user_id, period)
            .then(result => {
                res.status(200).json({
                    message: 'Investment summary fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get investment performance
    router.get('/performance', (req, res) => {
        InvestmentController.getPerformance(req.decodedBody.user_id)
            .then(result => {
                res.status(200).json({
                    message: 'Investment performance fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    return router;
}; 