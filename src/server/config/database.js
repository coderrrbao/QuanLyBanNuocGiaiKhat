// 1. Dùng import hiện đại thay cho require
import pg from 'pg';
const { Pool } = pg;

// Lưu ý: Nhớ thêm đuôi .js vào file nạp môi trường nếu nó cùng thư mục
import env from './environment.js';

// Khởi tạo Connection Pool dựa trên cấu hình đã nạp
const pool = new Pool({
    host: env.database.host,
    port: env.database.port,
    user: env.database.user,
    password: env.database.password,
    database: env.database.name,
    max: 20,                  // Tối đa 20 kết nối đồng thời trong bể
    idleTimeoutMillis: 30000, // Tự động ngắt kết nối nếu treo sau 30 giây
    connectionTimeoutMillis: 2000, // Báo lỗi nếu quá 2 giây không kết nối được vào DB
});

const toCamelCase = (value) => value.replace(/_([a-z0-9])/g, (_, character) => character.toUpperCase());

const normalizeQueryResult = (result) => ({
    ...result,
    rows: result.rows.map((row) => Object.fromEntries(
        Object.entries(row).map(([key, value]) => [toCamelCase(key), value])
    )),
});

const wrapClient = (client) => ({
    query: async (text, params) => normalizeQueryResult(await client.query(text, params)),
    release: () => client.release(),
});

// Kiểm tra trạng thái kết nối khi hệ thống bật lên
pool.on('connect', () => {
    console.log('💾 Kết nối thành công đến cơ sở dữ liệu PostgreSQL');
});

pool.on('error', (err) => {
    console.error('❌ Lỗi kết nối Database bất ngờ:', err.message);
});

// 2. Thay thế module.exports bằng cú pháp export hiện đại
const db = {
    // Hàm dùng chung để chạy các câu lệnh query SQL từ tầng Model/Entity
    query: async (text, params) => normalizeQueryResult(await pool.query(text, params)),
    // Hàm lấy trực tiếp 1 client ra nếu cần chạy Transaction nặng
    getClient: async () => wrapClient(await pool.connect()),
    close: async () => pool.end(),
};

export default db;