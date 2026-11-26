import dotenv from 'dotenv';
import { resolve } from 'node:path';

dotenv.config();
dotenv.config({ path: resolve(process.cwd(), '../../.env') });

const environment = {
    port: process.env.PORT || 3000,
    nodeEnv: process.env.NODE_ENV || 'development',
    
    database: {
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT, 10) || 5432,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        name: process.env.DB_NAME,
    },
    
    jwtSecret: process.env.JWT_SECRET,
};

// Kiểm tra nhanh xem có bị thiếu cấu hình database quan trọng không
if (!environment.database.host || !environment.database.password) {
    console.error("❌ LỖI KHỞI ĐỘNG: Thiếu cấu hình Database trong file .env!");
    process.exit(1); // Dừng hệ thống ngay lập tức
}

// 2. Xuất đối tượng ra bằng export default
export default environment;