import { Router, Request, Response } from 'express';
import { apiKeyAuth } from '../middleware/auth';
import { authRateLimiter } from '../middleware/rateLimiter';

const router = Router();

/**
 * @swagger
 * /apikey/secret:
 *   get:
 *     summary: API Key protected endpoint
 *     description: This endpoint requires a valid API key in the x-api-key header. The API key must match the value configured in the server environment.
 *     tags: [API Key]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: header
 *         name: x-api-key
 *         required: true
 *         description: API key for authentication
 *         schema:
 *           type: string
 *           example: 3b7f9d8e1e54c1a7d0e8b3f123f79ad12c3456a0dff1b9c88a5e91d3b71256ac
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
 *                   example: apikey
 *                 message:
 *                   type: string
 *                   example: You have successfully accessed the API Key protected endpoint!
 *                 data:
 *                   type: object
 *                   properties:
 *                     secret:
 *                       type: string
 *                       example: This is a secret message that requires API key authentication.
 *                     timestamp:
 *                       type: string
 *                       format: date-time
 *       401:
 *         description: Unauthorized - Invalid or missing API key
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: object
 *                   properties:
 *                     message:
 *                       type: string
 *                     statusCode:
 *                       type: number
 *       429:
 *         description: Too many requests - Rate limit exceeded
 */
router.get('/secret', authRateLimiter, apiKeyAuth, (req: Request, res: Response) => {
  res.json({
    endpoint: 'apikey',
    message: 'You have successfully accessed the API Key protected endpoint!',
    data: {
      secret: 'This is a secret message that requires API key authentication.',
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;

