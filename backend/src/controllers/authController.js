import { registerSchema, loginSchema } from '../validators/authValidator.js';

export function createAuthController(authService) {
  return {
    async register(req, res, next) {
      try {
        const data = registerSchema.parse(req.body);
        const result = await authService.register(data);
        res.status(201).json(result);
      } catch (err) {
        next(err);
      }
    },

    async login(req, res, next) {
      try {
        const data = loginSchema.parse(req.body);
        const result = await authService.login(data);
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },

    me(req, res) {
      res.status(200).json({ user: req.user });
    },
  };
}