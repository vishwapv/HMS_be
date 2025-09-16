const Income = require('../../models/Income');

class IncomeController {
    static async create(incomeData) {
        try {
            const income = new Income(incomeData);
            return await income.save();
        } catch (error) {
            throw error;
        }
    }

    static async getById(id, user_id) {
        try {
            return await Income.findOne({ _id: id, user_id: user_id });
        } catch (error) {
            throw error;
        }
    }

    static async getAllActive(user_id) {
        try {
            return await Income.find({
                user_id: user_id,
                is_active: true
            });
        } catch (error) {
            throw error;
        }
    }

    static async getAll(user_id) {
        try {
            return await Income.find({ user_id: user_id });
        } catch (error) {
            throw error;
        }
    }

    static async update(id, user_id, updateData) {
        try {
            return await Income.findOneAndUpdate(
                { _id: id, user_id: user_id },
                updateData,
                { new: true }
            );
        } catch (error) {
            throw error;
        }
    }

    static async delete(id, user_id) {
        try {
            return await Income.findOneAndUpdate(
                { _id: id, user_id: user_id },
                { is_active: false },
                { new: true }
            );
        } catch (error) {
            throw error;
        }
    }

    static async hardDelete(id, user_id) {
        try {
            return await Income.findOneAndDelete({ _id: id, user_id: user_id });
        } catch (error) {
            throw error;
        }
    }
}

module.exports = IncomeController; 