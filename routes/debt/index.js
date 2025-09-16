const express = require('express');
const verifyToken = require('../../verifyToken');
const DebtController = require('../../modules/debt');

module.exports = function (passport) {
    const router = express.Router();
    router.use('*', verifyToken);

    // Create new debt
    router.post('/', async (req, res) => {
        try {
            const debt = await DebtController.create({
                ...req.body,
                user_id: req.decodedBody.user_id
            });
            res.json(debt);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Get all debts with filters
    router.get('/', (req, res) => {
        const filters = {
            is_paid: req.query.is_paid,
            due_date_start: req.query.due_date_start,
            due_date_end: req.query.due_date_end
        };

        DebtController.getAll(req.decodedBody.user_id, filters)
            .then(result => {
                res.status(200).json({
                    message: 'Debts fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get debt by ID
    router.get('/:id', (req, res) => {
        DebtController.getById(req.params.id, req.decodedBody.user_id)
            .then(result => {
                res.status(200).json({
                    message: 'Debt fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Update debt
    router.put('/:id', (req, res) => {
        DebtController.update(req.params.id, req.body)
            .then(result => {
                res.status(200).json({
                    message: 'Debt updated successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Delete debt
    router.delete('/:id', (req, res) => {
        DebtController.delete(req.params.id)
            .then(result => {
                res.status(200).json({
                    message: 'Debt deleted successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Mark debt as paid
    router.put('/:id/mark-paid', (req, res) => {
        DebtController.markAsPaid(req.params.id)
            .then(result => {
                res.status(200).json({
                    message: 'Debt marked as paid successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get debt summary
    router.get('/summary', (req, res) => {
        DebtController.getSummary(req.decodedBody.user_id)
            .then(result => {
                res.status(200).json({
                    message: 'Debt summary fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get upcoming debts
    router.get('/upcoming', (req, res) => {
        const days = parseInt(req.query.days) || 30;
        DebtController.getUpcomingDebts(req.decodedBody.user_id, days)
            .then(result => {
                res.status(200).json({
                    message: 'Upcoming debts fetched successfully',
                    data: result
                });
            })
            .catch(err => {
                res.status(400).json({ error: err });
            });
    });

    // Get interest breakdown for a debt
    router.get('/:id/interest', async (req, res) => {
        try {
            const breakdown = await DebtController.getInterestBreakdown(req.params.id, req.decodedBody.user_id);
            res.json(breakdown);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Add repayment source to debt
    router.post('/:id/repayment-source', async (req, res) => {
        try {
            const debt = await DebtController.addRepaymentSource(req.params.id, req.decodedBody.user_id, req.body);
            res.json(debt);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Get repayment plan for a debt
    router.get('/:id/repayment-plan', async (req, res) => {
        try {
            const plan = await DebtController.calculateRepaymentPlan(req.params.id, req.decodedBody.user_id);
            res.json(plan);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Update business income
    router.put('/:id/business-income', async (req, res) => {
        try {
            const debt = await DebtController.updateBusinessIncome(
                req.params.id,
                req.decodedBody.user_id,
                req.body.actual_monthly_income
            );
            res.json(debt);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Update repayment strategy
    router.put('/:id/repayment-strategy', async (req, res) => {
        try {
            const debt = await DebtController.updateRepaymentStrategy(
                req.params.id,
                req.decodedBody.user_id,
                req.body
            );
            res.json(debt);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Update income allocations
    router.post('/:id/income-allocation', async (req, res) => {
        try {
            const debt = await DebtController.updateIncomeAllocation(
                req.params.id,
                req.decodedBody.user_id,
                req.body.allocations
            );
            res.json(debt);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Get repayment plan with income allocations
    router.get('/:id/repayment-plan', async (req, res) => {
        try {
            const plan = await DebtController.calculateRepaymentPlan(
                req.params.id,
                req.decodedBody.user_id
            );
            res.json({
                debt_summary: {
                    monthly_payment_required: plan.debt_details.monthly_payment,
                    remaining_amount: plan.debt_details.remaining_amount,
                    interest_rate: plan.debt_details.interest_rate,
                    monthly_interest: plan.monthly_interest
                },
                income_allocation: {
                    total_monthly_income: plan.income_summary.total_available,
                    allocated_to_debt: plan.income_summary.total_allocated,
                    unallocated_income: plan.income_summary.unallocated,
                    monthly_deficit: plan.monthly_deficit
                },
                income_sources: plan.income_sources.map(source => ({
                    source: source.source,
                    monthly_amount: source.monthly_amount,
                    frequency: source.frequency,
                    original_amount: source.original_amount,
                    allocation: {
                        amount: source.allocated_amount,
                        percentage: source.allocated_percentage
                    }
                })),
                repayment_schedule: {
                    current_monthly_payment: plan.payment_schedule.monthly_payment,
                    estimated_months_to_payoff: plan.estimated_payoff_months,
                    total_interest_cost: plan.payment_schedule.total_interest,
                    total_payment: plan.payment_schedule.total_payment,
                    expected_completion_date: plan.payment_schedule.completion_date
                },
                recommendations: plan.suggestions.map(suggestion => {
                    if (suggestion.type === 'allocation_needed') {
                        return {
                            type: 'action_needed',
                            message: suggestion.message,
                            unallocated_funds: suggestion.unallocated_amount
                        };
                    } else if (suggestion.type === 'available_sources') {
                        return {
                            type: 'available_income',
                            message: suggestion.message,
                            potential_sources: suggestion.sources.map(s => ({
                                source: s.source,
                                available_amount: s.monthly_amount,
                                suggested_allocation: s.suggested_allocation
                            }))
                        };
                    } else if (suggestion.type === 'extra_payment') {
                        return {
                            type: 'optimization',
                            message: suggestion.message,
                            potential_savings: suggestion.estimated_savings
                        };
                    }
                    return suggestion;
                })
            });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    return router;
}; 