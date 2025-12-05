import { Router, Request, Response } from 'express';
import { jwtAuth, AuthRequest } from '../middleware/auth';
import { loginRateLimiter, authRateLimiter } from '../middleware/rateLimiter';
import { validateUser } from '../auth/users';
import { generateToken } from '../auth/jwt';
import { createError } from '../middleware/errorHandler';

const router = Router();

interface LoginRequest {
  username: string;
  password: string;
}

/**
 * @swagger
 * /jwt/login:
 *   post:
 *     summary: Login and receive JWT token
 *     description: Authenticate with username and password to receive a JWT token. Valid users: admin/password123, user/user123, demo/demo123
 *     tags: [JWT]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - password
 *             properties:
 *               username:
 *                 type: string
 *                 example: admin
 *               password:
 *                 type: string
 *                 example: password123
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Login successful
 *                 token:
 *                   type: string
 *                   example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     username:
 *                       type: string
 *                     role:
 *                       type: string
 *       400:
 *         description: Bad request - Missing username or password
 *       401:
 *         description: Invalid credentials
 *       429:
 *         description: Too many requests - Rate limit exceeded
 */
router.post('/login', loginRateLimiter, (req: Request<{}, {}, LoginRequest>, res: Response) => {
  const { username, password } = req.body;

  if (!username || !password) {
    throw createError('Username and password are required', 400);
  }

  const user = validateUser(username, password);

  if (!user) {
    throw createError('Invalid username or password', 401);
  }

  const token = generateToken({
    userId: user.id,
    username: user.username,
    role: user.role,
  });

  res.json({
    success: true,
    message: 'Login successful',
    token,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
    },
  });
});

/**
 * @swagger
 * /jwt/profile:
 *   get:
 *     summary: Get user profile (JWT protected)
 *     description: Retrieve the authenticated user's profile using a JWT token. The token must be included in the Authorization header as "Bearer {token}".
 *     tags: [JWT]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: header
 *         name: Authorization
 *         required: true
 *         description: JWT token in the format "Bearer {token}"
 *         schema:
 *           type: string
 *           example: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *     responses:
 *       200:
 *         description: Success response
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 endpoint:
 *                   type: string
 *                   example: jwt
 *                 message:
 *                   type: string
 *                   example: Successfully retrieved user profile
 *                 user:
 *                   type: object
 *                   properties:
 *                     userId:
 *                       type: string
 *                     username:
 *                       type: string
 *                     role:
 *                       type: string
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       401:
 *         description: Unauthorized - Invalid or missing JWT token
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: object
 *       429:
 *         description: Too many requests - Rate limit exceeded
 */
router.get('/profile', authRateLimiter, jwtAuth, (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw createError('User not found', 401);
  }

  res.json({
    endpoint: 'jwt',
    message: 'Successfully retrieved user profile',
    user: req.user,
    timestamp: new Date().toISOString(),
  });
});

export default router;

