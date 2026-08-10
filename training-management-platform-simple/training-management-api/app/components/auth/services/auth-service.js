const bcrypt = require("bcryptjs");
const { User } = require("@training/training-management-data-model-simple");
const { ConflictError, UnauthorizedError } = require("../../../lib/errors");
const { generateToken } = require("../../../utils/jwt");
const logger = require("../../../configs/logger");

class AuthService {
    async register({ name, email, password }, context = {}) {
        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await User.findOne({
            where: { email: normalizedEmail },
            paranoid: false
        });

        if (existingUser) {
            const error = new ConflictError("Email is already registered.");
            logger.warn("Registration rejected", {
                requestId: context.requestId,
                reason: "Email already registered"
            });
            error.isLogged = true;
            throw error;
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const user = await User.create({
            name,
            email: normalizedEmail,
            password: passwordHash,
            role: "user"
        });

        logger.info("User registered", {
            requestId: context.requestId,
            userId: user.id,
            role: user.role
        });

        return {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        };
    }

    async login(email, password, context = {}) {
        const normalizedEmail = email.trim().toLowerCase();
        const user = await User.scope("withPassword").findOne({
            where: { email: normalizedEmail }
        });
        const passwordMatches = user ? await bcrypt.compare(password, user.password) : false;

        // The same response prevents callers from discovering which accounts exist.
        if (!user || !passwordMatches) {
            const error = new UnauthorizedError("Invalid email or password.");
            logger.warn("Login rejected", {
                requestId: context.requestId,
                reason: "Invalid credentials"
            });
            error.isLogged = true;
            throw error;
        }

        const accessToken = generateToken({
            userId: user.id,
            email: user.email,
            role: user.role
        });

        logger.info("Login succeeded", {
            requestId: context.requestId,
            userId: user.id,
            role: user.role
        });

        return {
            accessToken,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        };
    }
}

module.exports = AuthService;
