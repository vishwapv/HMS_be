const express = require('express');
const router = express.Router();
const PaymentHistory = require('../../models/PaymentHistory');
const Loan = require('../../models/Loan');
const Debt = require('../../models/Debt');
const verifyToken = require('../../verifyToken');

module.exports = function (passport) {
    // Record a new payment
    router.post('/record', verifyToken, async (req, res) => {
        try {
            const {
                obligation_type,
                obligation_id,
                amount_paid,
                payment_method,
                payment_date = new Date(),
                notes
            } = req.body;

            // Get the obligation (loan or debt)
            const ObligationModel = obligation_type === 'loan' ? Loan : Debt;
            const obligation = await ObligationModel.findOne({
                _id: obligation_id,
                user_id: req.decodedBody.user_id
            });

            if (!obligation) {
                return res.status(404).json({ error: `${obligation_type} not found` });
            }

            // Calculate interest and principal portions
            const annualRate = obligation.interest_rate / 100;
            let periodRate;

            // Calculate period rate based on payment frequency
            switch (obligation.payment_frequency) {
                case 'weekly':
                    periodRate = annualRate / 52;
                    break;
                case 'monthly':
                    periodRate = annualRate / 12;
                    break;
                case 'yearly':
                    periodRate = annualRate;
                    break;
                default:
                    periodRate = annualRate / 12; // Default to monthly
            }

            const interestPaid = obligation.remaining_amount * periodRate;
            const principalPaid = amount_paid - interestPaid;
            const newRemainingBalance = obligation.remaining_amount - principalPaid;

            // Create payment history record
            const paymentRecord = new PaymentHistory({
                user_id: req.decodedBody.user_id,
                obligation_id,
                obligation_type,
                payment_date,
                amount_paid,
                principal_paid: principalPaid,
                interest_paid: interestPaid,
                payment_frequency: obligation.payment_frequency,
                remaining_balance: newRemainingBalance,
                payment_method,
                notes
            });

            // Update the obligation's remaining amount and total paid
            await ObligationModel.findByIdAndUpdate(obligation_id, {
                remaining_amount: newRemainingBalance,
                total_paid: obligation.total_paid + amount_paid,
                last_payment_date: payment_date,
                $push: {
                    payment_history: {
                        amount: amount_paid,
                        date: payment_date,
                        principal: principalPaid,
                        interest: interestPaid
                    }
                }
            });

            await paymentRecord.save();

            res.json({
                message: 'Payment recorded successfully',
                payment: paymentRecord,
                new_balance: newRemainingBalance
            });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Get payment history for a specific obligation
    router.get('/history/:type/:id', verifyToken, async (req, res) => {
        try {
            const { type, id } = req.params;
            const payments = await PaymentHistory.find({
                user_id: req.decodedBody.user_id,
                obligation_type: type,
                obligation_id: id
            }).sort({ payment_date: -1 });

            res.json(payments);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // Get all payments summary
    router.get('/summary', verifyToken, async (req, res) => {
        try {
            const payments = await PaymentHistory.find({
                user_id: req.decodedBody.user_id
            });

            const summary = {
                total_payments: payments.length,
                total_amount_paid: 0,
                total_principal_paid: 0,
                total_interest_paid: 0,
                by_type: {
                    loan: {
                        count: 0,
                        amount: 0,
                        principal: 0,
                        interest: 0
                    },
                    debt: {
                        count: 0,
                        amount: 0,
                        principal: 0,
                        interest: 0
                    }
                },
                by_frequency: {
                    weekly: { count: 0, amount: 0 },
                    monthly: { count: 0, amount: 0 },
                    yearly: { count: 0, amount: 0 }
                }
            };

            payments.forEach(payment => {
                summary.total_amount_paid += payment.amount_paid;
                summary.total_principal_paid += payment.principal_paid;
                summary.total_interest_paid += payment.interest_paid;

                // By type
                summary.by_type[payment.obligation_type].count++;
                summary.by_type[payment.obligation_type].amount += payment.amount_paid;
                summary.by_type[payment.obligation_type].principal += payment.principal_paid;
                summary.by_type[payment.obligation_type].interest += payment.interest_paid;

                // By frequency
                summary.by_frequency[payment.payment_frequency].count++;
                summary.by_frequency[payment.payment_frequency].amount += payment.amount_paid;
            });

            res.json(summary);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    return router;
}; 