process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/sctf_test?schema=public';
process.env.MANAGEMENT_API_KEY = 'integration-management-key';
process.env.LOCAL_ACTOR_EMAIL = 'integration@sctf.test';
process.env.CORS_ORIGINS = 'http://localhost:3000';
