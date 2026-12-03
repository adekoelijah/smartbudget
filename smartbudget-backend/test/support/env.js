// Must be imported before the app: keeps tests away from real .env files,
// real databases and the real email provider.
process.env.DOTENV_CONFIG_PATH = "test/support/no-such.env";
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-access-secret";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
process.env.FRONTEND_URL = "http://localhost:5173";
process.env.API_URL = "http://localhost:5000/api";
process.env.RESEND_API_KEY = "";
