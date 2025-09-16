const express = require('express');
const verifyToken = require('../../verifyToken/index');
const LoanController = require('../../modules/loan');
const Income = require('../../models/Income');

module.exports = function (passport) {
    const router = express.Router();
    router.use('*', verifyToken);

    // Create new loan
    router.post('/', async (req, res) => {
        try {
            const loan = await LoanController.create({
                ...req.body,
                user_id: req.decodedBody.user_id
            });
            res.json(loan);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Add repayment source
    router.post('/:id/repayment-source', async (req, res) => {
        try {
            const loan = await LoanController.addRepaymentSource(
                req.params.id,
                req.decodedBody.user_id,
                req.body
            );
            res.json(loan);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Get repayment plan for a loan
    router.get('/:id/repayment-plan', verifyToken, async (req, res) => {
        try {
            const loan = await LoanController.getById(req.params.id, req.decodedBody.user_id);

            if (!loan) {
                return res.status(404).json({ error: 'Loan not found' });
            }

            // Get all active income sources directly using Income model
            const incomes = await Income.find({
                user_id: req.decodedBody.user_id,
                is_active: 1
            });

            // Calculate monthly amounts for each income based on frequency
            const processedIncomes = incomes.map(income => {
                let monthlyAmount = income.amount;
                if (income.frequency === 'weekly') {
                    monthlyAmount = income.amount * 4; // Approximate 4 weeks per month
                } else if (income.frequency === 'yearly') {
                    monthlyAmount = income.amount / 12;
                }

                return {
                    income_id: income._id,
                    source: income.source,
                    monthly_amount: monthlyAmount,
                    frequency: income.frequency,
                    original_amount: income.amount,
                    allocated_amount: 0,
                    allocated_percentage: 0
                };
            });

            // Sort incomes by monthly amount in descending order
            processedIncomes.sort((a, b) => b.monthly_amount - a.monthly_amount);

            // Calculate total available income
            const totalAvailable = processedIncomes.reduce((sum, income) => sum + income.monthly_amount, 0);

            // Calculate monthly interest
            const monthlyInterest = (loan.remaining_amount * loan.interest_rate) / 100 / 12;

            // Get current allocations (if any)
            const currentAllocations = loan.income_allocations || [];

            const response = {
                loan_details: {
                    type: loan.type,
                    remaining_amount: loan.remaining_amount,
                    monthly_payment: loan.monthly_payment,
                    interest_rate: loan.interest_rate
                },
                monthly_interest: monthlyInterest,
                income_summary: {
                    total_available: totalAvailable,
                    total_allocated: 0,
                    unallocated: totalAvailable
                },
                income_sources: processedIncomes,
                current_allocations: currentAllocations,
                monthly_deficit: loan.monthly_payment,
                estimated_payoff_months: null,
                payment_schedule: {
                    monthly_payment: 0,
                    total_interest: null,
                    total_payment: null,
                    completion_date: null
                },
                suggestions: []
            };

            // Add suggestions based on available income
            if (totalAvailable >= loan.monthly_payment) {
                // Suggest allocations from available income sources
                const suggestions = [];
                let remainingNeeded = loan.monthly_payment;

                suggestions.push({
                    type: 'allocation_needed',
                    message: `Need to allocate ₹${loan.monthly_payment} more from your monthly income to meet the required payment of ₹${loan.monthly_payment}.`,
                    unallocated_amount: totalAvailable
                });

                const sourceSuggestions = processedIncomes.map(income => ({
                    source: income.source,
                    monthly_amount: income.monthly_amount,
                    suggested_allocation: Math.min(income.monthly_amount, remainingNeeded)
                }));

                suggestions.push({
                    type: 'available_sources',
                    message: 'You have the following unallocated income sources:',
                    sources: sourceSuggestions
                });

                response.suggestions = suggestions;

                // Calculate estimated payoff
                const monthlyPayment = loan.monthly_payment;
                const remainingAmount = loan.remaining_amount;
                const monthlyRate = loan.interest_rate / 100 / 12;

                // Calculate number of months using loan amortization formula
                const numberOfMonths = Math.ceil(
                    Math.log(monthlyPayment / (monthlyPayment - (monthlyRate * remainingAmount))) /
                    Math.log(1 + monthlyRate)
                );

                response.estimated_payoff_months = numberOfMonths;
                response.payment_schedule = {
                    monthly_payment: monthlyPayment,
                    total_interest: (monthlyPayment * numberOfMonths) - remainingAmount,
                    total_payment: monthlyPayment * numberOfMonths,
                    completion_date: new Date(Date.now() + (numberOfMonths * 30 * 24 * 60 * 60 * 1000))
                };
            } else {
                // Add suggestions for insufficient income
                response.suggestions = [
                    {
                        type: 'allocation_needed',
                        message: `Need to allocate ₹${loan.monthly_payment} more from your monthly income to meet the required payment of ₹${loan.monthly_payment}.`,
                        unallocated_amount: totalAvailable
                    },
                    {
                        type: 'available_sources',
                        message: 'You have the following unallocated income sources:',
                        sources: processedIncomes.map(income => ({
                            source: income.source,
                            monthly_amount: income.monthly_amount,
                            suggested_allocation: income.monthly_amount
                        }))
                    }
                ];
            }

            res.json(response);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Update repayment strategy
    router.put('/:id/repayment-strategy', async (req, res) => {
        try {
            const loan = await LoanController.updateRepaymentStrategy(
                req.params.id,
                req.decodedBody.user_id,
                req.body
            );
            res.json(loan);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Get all loans
    router.get('/', async (req, res) => {
        try {
            const loans = await LoanController.getAll(req.decodedBody.user_id, req.query);
            res.json(loans);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Get loan by ID
    router.get('/:id', async (req, res) => {
        try {
            const loan = await LoanController.getById(req.params.id, req.decodedBody.user_id);
            res.json(loan);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Update loan
    router.put('/:id', (req, res) => {
        LoanController.update(req.params.id, req.body)
            .then(result => {
                res.status(200).json({
                    message: 'Loan updated successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Delete loan
    router.delete('/:id', (req, res) => {
        LoanController.delete(req.params.id)
            .then(result => {
                res.status(200).json({
                    message: 'Loan deleted successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get loan summary
    router.get('/summary', (req, res) => {
        LoanController.getSummary(req.decodedBody.user_id)
            .then(result => {
                res.status(200).json({
                    message: 'Loan summary fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get loan payment schedule
    router.get('/:id/schedule', (req, res) => {
        LoanController.getPaymentSchedule(req.params.id)
            .then(result => {
                res.status(200).json({
                    message: 'Loan payment schedule fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    return router;
}; 