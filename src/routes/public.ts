import { Router, Request, Response } from 'express';

const router = Router();

/**
 * @swagger
 * /public/hello:
 *   get:
 *     summary: Public endpoint (no authentication required)
 *     description: This endpoint is accessible without any authentication. It returns a simple greeting message. No headers or parameters required.
 *     tags: [Public]
 *     parameters: []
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
 *                   example: public
 *                 message:
 *                   type: string
 *                   example: Hello from the public endpoint!
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                   example: "2024-01-15T10:30:00.000Z"
 */
router.get('/hello', (req: Request, res: Response) => {
  res.json({
    endpoint: 'public',
    message: 'Hello from the public endpoint!',
    timestamp: new Date().toISOString(),
  });
});

export default router;

