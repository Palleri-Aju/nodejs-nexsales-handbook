const AuthService = require("../services/auth-service");
const { validateLogin, validateRegistration } = require("../../../utils/validation");

class AuthController {
    constructor() {
        this.service = new AuthService();
    }

    async register(req, res, next) {
        try {
            validateRegistration(req.body);
            const context = { requestId: req.requestId };
            const user = await this.service.register(req.body, context);
            return res.status(201).json(user);
        } catch (error) {
            return next(error);
        }
    }

    async login(req, res, next) {
        try {
            validateLogin(req.body);
            const context = { requestId: req.requestId };
            const result = await this.service.login(req.body.email, req.body.password, context);
            return res.status(200).json(result);
        } catch (error) {
            return next(error);
        }
    }
}

module.exports = AuthController;
