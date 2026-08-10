"use strict";

const bcrypt = require("bcryptjs");

const adminId = "44444444-4444-4444-8444-444444444444";

module.exports = {
    async up(queryInterface) {
        const now = new Date();

        // This fixed classroom credential must be replaced by secure provisioning in production.
        const passwordHash = await bcrypt.hash("Admin@123", 12);

        await queryInterface.bulkInsert("users", [
            {
                id: adminId,
                name: "Admin User",
                email: "admin@nexsales.com",
                password: passwordHash,
                role: "admin",
                created_at: now,
                updated_at: now
            }
        ]);
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete("users", { id: adminId });
    }
};
