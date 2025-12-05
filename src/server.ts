import express, { Express } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { requestLogger } from './middleware/logger';
import { errorHandler } from './middleware/errorHandler';
import publicRoutes from './routes/public';
import apikeyRoutes from './routes/apikey';
import jwtRoutes from './routes/jwt';
import oauth2Routes from './routes/oauth2';

const app: Express = express();

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Multi-Auth Demo API',
      version: '1.0.0',
      description: 'A demonstration API server showcasing multiple authentication methods',
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}`,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        ApiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'x-api-key',
          description: 'API Key authentication. Include your API key in the x-api-key header.',
        },
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token authentication. Include the token in the Authorization header as "Bearer {token}".',
        },
        OAuth2: {
          type: 'oauth2',
          flows: {
            authorizationCode: {
              authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
              tokenUrl: 'https://oauth2.googleapis.com/token',
              scopes: {
                'openid': 'OpenID Connect',
                'email': 'Access to email address',
                'profile': 'Access to profile information',
              },
            },
          },
          description: 'OAuth 2.0 authentication with Google. Use /oauth2/login to initiate the flow.',
        },
      },
    },
    tags: [
      {
        name: 'Public',
        description: 'Public endpoints that require no authentication',
      },
      {
        name: 'API Key',
        description: 'Endpoints protected by API Key authentication',
      },
      {
        name: 'JWT',
        description: 'Endpoints using JSON Web Token authentication',
      },
      {
        name: 'OAuth 2.0',
        description: 'Endpoints using OAuth 2.0 authentication with Google',
      },
    ],
  },
  apis: [
    // When running with ts-node, __dirname is src/, so routes are in ./routes/
    path.join(__dirname, 'routes', '*.ts'),
    path.join(__dirname, 'routes', '*.js'),
    // Also try from project root
    path.resolve(process.cwd(), 'src', 'routes', '*.ts'),
  ],
};

// Debug: Log which files swagger-jsdoc will try to read
if (process.env.NODE_ENV === 'development') {
  console.log('🔍 Swagger will read files from:');
  swaggerOptions.apis.forEach((apiPath) => {
    console.log('   -', apiPath);
  });
}

let swaggerSpec = swaggerJsdoc(swaggerOptions);

// Manually add JWT login endpoint if it's missing (workaround for swagger-jsdoc parsing issue)
if (!swaggerSpec.paths || !swaggerSpec.paths['/jwt/login']) {
  if (!swaggerSpec.paths) {
    swaggerSpec.paths = {};
  }
  swaggerSpec.paths['/jwt/login'] = {
    post: {
      summary: 'Login and receive JWT token',
      description: 'Authenticate with username and password to receive a JWT token. Valid users: admin/password123, user/user123, demo/demo123',
      tags: ['JWT'],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['username', 'password'],
              properties: {
                username: {
                  type: 'string',
                  example: 'admin',
                },
                password: {
                  type: 'string',
                  example: 'password123',
                },
              },
            },
          },
        },
      },
      responses: {
        '200': {
          description: 'Login successful',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: {
                    type: 'boolean',
                    example: true,
                  },
                  message: {
                    type: 'string',
                    example: 'Login successful',
                  },
                  token: {
                    type: 'string',
                    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
                  },
                  user: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      username: { type: 'string' },
                      role: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
        '400': {
          description: 'Bad request - Missing username or password',
        },
        '401': {
          description: 'Invalid credentials',
        },
        '429': {
          description: 'Too many requests - Rate limit exceeded',
        },
      },
    },
  };
  console.log('⚠️  Manually added /jwt/login endpoint (swagger-jsdoc parsing workaround)');
}

// Log Swagger spec generation (for debugging)
if (process.env.NODE_ENV === 'development') {
  const endpointCount = Object.keys(swaggerSpec.paths || {}).length;
  const endpoints = Object.keys(swaggerSpec.paths || {});
  console.log('📝 Swagger spec generated with', endpointCount, 'endpoints:');
  endpoints.forEach((path) => {
    const methods = Object.keys(swaggerSpec.paths[path] || {});
    methods.forEach((method) => {
      console.log(`   ${method.toUpperCase()} ${path}`);
    });
  });
  
  // Specifically check for JWT login
  if (swaggerSpec.paths && swaggerSpec.paths['/jwt/login']) {
    console.log('✅ /jwt/login endpoint found in spec');
  } else {
    console.log('❌ /jwt/login endpoint NOT found in spec');
  }
}

// Middleware
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(requestLogger);

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '../public')));

// Swagger UI with custom options
const swaggerUiOptions = {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Multi-Auth Demo API Documentation',
  customCssUrl: null,
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    filter: true,
    tryItOutEnabled: true,
    supportedSubmitMethods: ['get', 'post', 'put', 'delete', 'patch'],
    validatorUrl: null, // Disable online validator
    docExpansion: 'list', // Show endpoints collapsed by default
    defaultModelsExpandDepth: 2,
    defaultModelExpandDepth: 2,
    displayOperationId: false,
    showExtensions: true,
    showCommonExtensions: true,
  },
};

app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerUiOptions));

// Swagger JSON endpoint
app.get('/docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// Routes
app.use('/public', publicRoutes);
app.use('/apikey', apikeyRoutes);
app.use('/jwt', jwtRoutes);
app.use('/oauth2', oauth2Routes);

// Root route - serve the frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Error handler (must be last)
app.use(errorHandler);

// Start server
const PORT = env.PORT;

app.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
  console.log(`📚 API Documentation available at http://localhost:${PORT}/docs`);
  console.log(`🌐 Frontend Dashboard available at http://localhost:${PORT}/`);
});



