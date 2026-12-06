process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgres://mara:mara@localhost:5432/mara_test';
process.env.DEV_AUTH_BYPASS = 'true';
process.env.RESTAURANT_WHATSAPP = '5531999999999';
process.env.RATE_LIMIT_PUBLIC = '1000';
process.env.RATE_LIMIT_ORDERS = '1000';
process.env.UPLOAD_DIR = 'test-uploads';
