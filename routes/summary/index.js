const express = require('express');
const router = express.Router();
const Debt = require('../../models/Debt');
const Loan = require('../../models/Loan');
const verifyToken = require('../../verifyToken');

module.exports = function (passport) {
    // Get total financial obligations summary
    router.get('/obligations', verifyToken, async (req, res) => {
        try {
            // Get all active debts
            const debts = await Debt.find({
                user_id: req.decodedBody.user_id,
                is_active: 1
            });

            // Get all active loans
            const loans = await Loan.find({
                user_id: req.decodedBody.user_id,
                is_active: 1
            });

            // Calculate debt summaries
            const debtSummary = {
                total_original_amount: 0,
                total_remaining_amount: 0,
                total_paid: 0,
                total_interest_paid: 0,
                monthly_payment_total: 0,
                monthly_interest_total: 0,
                count: debts.length,
                by_type: {}
            };

            debts.forEach(debt => {
                debtSummary.total_original_amount += debt.amount;
                debtSummary.total_remaining_amount += debt.remaining_amount;
                debtSummary.total_paid += debt.total_paid;
                debtSummary.monthly_payment_total += debt.monthly_payment;

                // Calculate interest paid (total_paid - (original_amount - remaining_amount))
                const principalPaid = debt.amount - debt.remaining_amount;
                const interestPaid = debt.total_paid - principalPaid;
                debtSummary.total_interest_paid += interestPaid;

                // Calculate current monthly interest
                const monthlyInterest = (debt.remaining_amount * debt.interest_rate) / 1200; // Convert annual rate to monthly
                debtSummary.monthly_interest_total += monthlyInterest;

                // Group by type
                if (!debtSummary.by_type[debt.type]) {
                    debtSummary.by_type[debt.type] = {
                        count: 0,
                        total_amount: 0,
                        remaining_amount: 0
                    };
                }
                debtSummary.by_type[debt.type].count++;
                debtSummary.by_type[debt.type].total_amount += debt.amount;
                debtSummary.by_type[debt.type].remaining_amount += debt.remaining_amount;
            });

            // Calculate loan summaries
            const loanSummary = {
                total_original_amount: 0,
                total_remaining_amount: 0,
                total_paid: 0,
                total_interest_paid: 0,
                monthly_payment_total: 0,
                monthly_interest_total: 0,
                count: loans.length,
                by_type: {}
            };

            loans.forEach(loan => {
                loanSummary.total_original_amount += loan.amount;
                loanSummary.total_remaining_amount += loan.remaining_amount;
                loanSummary.total_paid += (loan.amount - loan.remaining_amount);
                loanSummary.monthly_payment_total += loan.monthly_payment;

                // Calculate interest paid (monthly_payment * months_elapsed - principal_paid)
                const startDate = new Date(loan.start_date);
                const monthsElapsed = (new Date() - startDate) / (1000 * 60 * 60 * 24 * 30.44); // Approximate months
                const totalPaid = loan.monthly_payment * monthsElapsed;
                const principalPaid = loan.amount - loan.remaining_amount;
                const interestPaid = totalPaid - principalPaid;
                loanSummary.total_interest_paid += interestPaid;

                // Calculate current monthly interest
                const monthlyInterest = (loan.remaining_amount * loan.interest_rate) / 1200;
                loanSummary.monthly_interest_total += monthlyInterest;

                // Group by type
                if (!loanSummary.by_type[loan.type]) {
                    loanSummary.by_type[loan.type] = {
                        count: 0,
                        total_amount: 0,
                        remaining_amount: 0
                    };
                }
                loanSummary.by_type[loan.type].count++;
                loanSummary.by_type[loan.type].total_amount += loan.amount;
                loanSummary.by_type[loan.type].remaining_amount += loan.remaining_amount;
            });

            // Calculate combined totals
            const combinedSummary = {
                total_obligations: {
                    original_amount: debtSummary.total_original_amount + loanSummary.total_original_amount,
                    remaining_amount: debtSummary.total_remaining_amount + loanSummary.total_remaining_amount,
                    total_paid: debtSummary.total_paid + loanSummary.total_paid,
                    total_interest_paid: debtSummary.total_interest_paid + loanSummary.total_interest_paid,
                    monthly_payment: debtSummary.monthly_payment_total + loanSummary.monthly_payment_total,
                    monthly_interest: debtSummary.monthly_interest_total + loanSummary.monthly_interest_total
                },
                debts: {
                    summary: {
                        total_amount: debtSummary.total_original_amount,
                        remaining_amount: debtSummary.total_remaining_amount,
                        total_paid: debtSummary.total_paid,
                        interest_paid: debtSummary.total_interest_paid,
                        monthly_payment: debtSummary.monthly_payment_total,
                        monthly_interest: debtSummary.monthly_interest_total,
                        count: debtSummary.count
                    },
                    by_type: debtSummary.by_type
                },
                loans: {
                    summary: {
                        total_amount: loanSummary.total_original_amount,
                        remaining_amount: loanSummary.total_remaining_amount,
                        total_paid: loanSummary.total_paid,
                        interest_paid: loanSummary.total_interest_paid,
                        monthly_payment: loanSummary.monthly_payment_total,
                        monthly_interest: loanSummary.monthly_interest_total,
                        count: loanSummary.count
                    },
                    by_type: loanSummary.by_type
                }
            };

            res.json(combinedSummary);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    return router;
}; 