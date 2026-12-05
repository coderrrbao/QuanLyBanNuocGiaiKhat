-- Active: 1781773893375@@127.0.0.1@5432@NuocGiaiKhatDB@public
-- =============================================================================
-- FILE: db.sql (FULL SYSTEM BACKEND SCHEMA + FIXED SEED DATA - 28 TABLES)
-- HE THONG QUAN LY CHUOI AP QUAN CA PHE / DO UONG (MULTI-BRANCH POS)
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 0. DROP & RECREATE SCHEMA (RESET TOAN BO DATABASE)
-- -----------------------------------------------------------------------------
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;

GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;

-- Standard Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- HÀM TRIGGER TỰ ĐỘNG CẬP NHẬT updated_at DÙNG CHUNG
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==============================================================================
-- 1. NHÓM ĐA CHI NHÁNH & THIẾT BỊ POS (MULTI-BRANCH & TERMINALS)
-- ==============================================================================

CREATE TABLE branch (
    branch_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    branch_code VARCHAR(50) NOT NULL UNIQUE,
    branch_name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20),
    default_initial_balance NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (default_initial_balance >= 0),
    opening_time TIME NOT NULL DEFAULT '07:00:00',
    closing_time TIME NOT NULL DEFAULT '22:00:00',
    address TEXT NOT NULL,
    is_central_hub BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

CREATE TRIGGER set_timestamp_branch BEFORE UPDATE ON branch FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

-- ==============================================================================
-- 2. NHÓM PHÂN QUYỀN ĐƠN GIẢN (SIMPLE RBAC THEO PLATFORM)
-- ==============================================================================

CREATE TABLE role (
    role_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role_code VARCHAR(50) NOT NULL UNIQUE, -- 'ADMIN', 'MANAGER', 'STAFF'
    role_name VARCHAR(100) NOT NULL,       -- 'Quản trị', 'Quản lý cửa hàng', 'Nhân viên POS'
    allowed_platform VARCHAR(20) NOT NULL DEFAULT 'POS' CHECK (
        allowed_platform IN ('ADMIN', 'POS')
    ),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

CREATE TRIGGER set_timestamp_role BEFORE UPDATE ON role FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

-- ==============================================================================
-- 3. NHÓM DANH MỤC & ĐỐI TÁC (MASTER DATA)
-- ==============================================================================

CREATE TABLE category (
    category_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_code VARCHAR(50) NOT NULL UNIQUE,
    category_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

CREATE TRIGGER set_timestamp_category BEFORE UPDATE ON category FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE supplier (
    supplier_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    supplier_code VARCHAR(50) NOT NULL UNIQUE,
    supplier_name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20),
    contact_person VARCHAR(100),
    email VARCHAR(100),
    bank_account_number VARCHAR(50),
    bank_name VARCHAR(100),
    address TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

CREATE TRIGGER set_timestamp_supplier BEFORE UPDATE ON supplier FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE ingredient (
    ingredient_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ingredient_code VARCHAR(50) NOT NULL UNIQUE,
    ingredient_name VARCHAR(255) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    default_unit_cost NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (default_unit_cost >= 0),
    loss_tolerance_percentage NUMERIC(5, 2) NOT NULL DEFAULT 5.00 CHECK (
        loss_tolerance_percentage >= 0
        AND loss_tolerance_percentage <= 100
    ),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

CREATE TRIGGER set_timestamp_ingredient BEFORE UPDATE ON ingredient FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE employee (
    employee_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    employee_code VARCHAR(50) NOT NULL UNIQUE,
    role_id INT REFERENCES role (role_id) ON DELETE SET NULL,
    branch_id INT REFERENCES branch (branch_id) ON DELETE SET NULL,
    full_name VARCHAR(100) NOT NULL,
    hourly_wage NUMERIC(18, 2) CHECK (hourly_wage >= 0),
    gender VARCHAR(10) CHECK (
        gender IN ('male', 'female', 'other')
    ),
    dob DATE,
    phone_number VARCHAR(20) NOT NULL UNIQUE,
    pin_code VARCHAR(255) NOT NULL, -- Chuỗi hash bcrypt (60 ký tự)
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

CREATE TRIGGER set_timestamp_employee BEFORE UPDATE ON employee FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE pos_pin_login_attempt (
    client_key VARCHAR(64) PRIMARY KEY,
    failed_attempts INT NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
    locked_until TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "user" (
    user_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    employee_id INT UNIQUE REFERENCES employee (employee_id) ON DELETE SET NULL,
    role_id INT NOT NULL REFERENCES role (role_id) ON DELETE RESTRICT,
    username VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(100) NOT NULL DEFAULT 'Admin',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

CREATE TRIGGER set_timestamp_user BEFORE UPDATE ON "user" FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE membership_tier (
    tier_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tier_code VARCHAR(50) NOT NULL UNIQUE,
    tier_name VARCHAR(100) NOT NULL,
    discount_percentage INT NOT NULL DEFAULT 0 CHECK (
        discount_percentage >= 0
        AND discount_percentage <= 100
    ),
    min_spending_required NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (min_spending_required >= 0),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

CREATE TRIGGER set_timestamp_membership_tier BEFORE UPDATE ON membership_tier FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE product (
    product_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    product_code VARCHAR(50) NOT NULL UNIQUE,
    product_name VARCHAR(255) NOT NULL,
    category_id INT REFERENCES category (category_id) ON DELETE SET NULL,
    price NUMERIC(18, 2) NOT NULL CHECK (price >= 0),
    product_type VARCHAR(50) NOT NULL CHECK (product_type IN ('packaged', 'processed')),
    image_url TEXT,
    volume INT DEFAULT NULL CHECK (volume >= 0),
    unit VARCHAR(20) NOT NULL DEFAULT 'ly',
    processing_status VARCHAR(50) NOT NULL DEFAULT 'active' CHECK (processing_status IN ('active', 'hidden')),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

CREATE TRIGGER set_timestamp_product BEFORE UPDATE ON product FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_product_category ON product (category_id);

CREATE TABLE branch_inventory_threshold (
    threshold_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE CASCADE,
    item_type VARCHAR(20) NOT NULL CHECK (
        item_type IN ('INGREDIENT', 'PRODUCT')
    ),
    ingredient_id INT DEFAULT NULL REFERENCES ingredient (ingredient_id) ON DELETE CASCADE,
    product_id INT DEFAULT NULL REFERENCES product (product_id) ON DELETE CASCADE,
    min_threshold NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (min_threshold >= 0),
    max_threshold NUMERIC(10, 2) CHECK (
        max_threshold >= min_threshold
    ),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_threshold_item CHECK (
        (
            item_type = 'INGREDIENT'
            AND ingredient_id IS NOT NULL
            AND product_id IS NULL
        )
        OR (
            item_type = 'PRODUCT'
            AND product_id IS NOT NULL
            AND ingredient_id IS NULL
        )
    ),
    CONSTRAINT uq_branch_ingredient UNIQUE (branch_id, ingredient_id),
    CONSTRAINT uq_branch_product_threshold UNIQUE (branch_id, product_id)
);

CREATE TRIGGER set_timestamp_bit BEFORE UPDATE ON branch_inventory_threshold FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE branch_product_price (
    branch_price_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE CASCADE,
    product_id INT NOT NULL REFERENCES product (product_id) ON DELETE CASCADE,
    custom_price NUMERIC(18, 2) NOT NULL CHECK (custom_price >= 0),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_branch_product UNIQUE (branch_id, product_id)
);

CREATE TRIGGER set_timestamp_bpp BEFORE UPDATE ON branch_product_price FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE promotion (
    promotion_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    promotion_code VARCHAR(50) NOT NULL UNIQUE,
    promotion_name VARCHAR(255) NOT NULL,
    promotion_type VARCHAR(20) NOT NULL DEFAULT 'AUTO' CHECK (
        promotion_type IN ('AUTO', 'VOUCHER')
    ),
    voucher_code VARCHAR(50) DEFAULT NULL UNIQUE,
    category_id INT DEFAULT NULL REFERENCES category (category_id) ON DELETE SET NULL,
    product_id INT DEFAULT NULL REFERENCES product (product_id) ON DELETE SET NULL,
    branch_id INT DEFAULT NULL REFERENCES branch (branch_id) ON DELETE SET NULL,
    discount_percentage INT NOT NULL CHECK (
        discount_percentage >= 0
        AND discount_percentage <= 100
    ),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

CREATE TRIGGER set_timestamp_promotion BEFORE UPDATE ON promotion FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE customer (
    customer_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_code VARCHAR(50) NOT NULL UNIQUE,
    phone_number VARCHAR(20) NOT NULL UNIQUE,
    full_name VARCHAR(100) DEFAULT NULL,
    gender VARCHAR(10) CHECK (
        gender IN ('male', 'female', 'other')
    ),
    total_spent NUMERIC(18, 2) NOT NULL DEFAULT 0,
    tier_id INT REFERENCES membership_tier (tier_id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

CREATE TRIGGER set_timestamp_customer BEFORE UPDATE ON customer FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_customer_phone ON customer (phone_number);

-- ==============================================================================
-- 4. NHÓM PHÂN CA, PHIÊN LÀM VIỆC & ĐIỂM DANH AI
-- ==============================================================================

CREATE TABLE shift_schedule (
    schedule_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    schedule_code VARCHAR(50) NOT NULL UNIQUE,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE CASCADE,
    employee_id INT NOT NULL REFERENCES employee (employee_id) ON DELETE CASCADE,
    work_date DATE NOT NULL,
    shift_name VARCHAR(50) NOT NULL,
    assigned_role VARCHAR(50) NOT NULL DEFAULT 'Thu ngân chính',
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    schedule_status VARCHAR(20) NOT NULL DEFAULT 'assigned' CHECK (
        schedule_status IN (
            'assigned',
            'completed',
            'absent',
            'cancelled'
        )
    ),
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_shift_schedule BEFORE UPDATE ON shift_schedule FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();
CREATE INDEX idx_shift_schedule_employee_date ON shift_schedule (employee_id, work_date);

CREATE TABLE work_shift (
    shift_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    shift_code VARCHAR(50) NOT NULL UNIQUE,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    employee_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    schedule_id INT DEFAULT NULL REFERENCES shift_schedule (schedule_id) ON DELETE SET NULL,
    open_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    close_time TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    employee_name_snapshot VARCHAR(100),
    initial_balance NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (initial_balance >= 0),
    actual_balance NUMERIC(18, 2) DEFAULT 0 CHECK (actual_balance >= 0),
    difference_amount NUMERIC(18, 2) DEFAULT 0,
    difference_status VARCHAR(50) DEFAULT 'NONE' CHECK (
        difference_status IN (
            'NONE',
            'PENDING',
            'storeExpense',
            'refundCustomer'
        )
    ),
    total_cash_sales NUMERIC(18, 2) DEFAULT 0,
    total_bank_turnover NUMERIC(18, 2) DEFAULT 0,
    total_expense_paid_from_till NUMERIC(18, 2) DEFAULT 0,
    shift_status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (
        shift_status IN (
            'open',
            'closed',
            'forceClosed'
        )
    ),
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_work_shift BEFORE UPDATE ON work_shift FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE shift_attendance_log (
    log_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE CASCADE,
    shift_id INT REFERENCES work_shift (shift_id) ON DELETE SET NULL,
    employee_id INT NOT NULL REFERENCES employee (employee_id) ON DELETE CASCADE,
    action_type VARCHAR(20) NOT NULL CHECK (
        action_type IN ('openShift', 'closeShift')
    ),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 5. NHÓM BÁN THÀNH PHẨM (BTP), CÔNG THỨC ĐA TẦNG & TOPPING
-- ==============================================================================

CREATE TABLE semi_product (
    semi_product_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    semi_product_code VARCHAR(50) NOT NULL UNIQUE,
    semi_product_name VARCHAR(255) NOT NULL,
    output_unit VARCHAR(20) NOT NULL,
    batch_standard_output NUMERIC(10, 2) NOT NULL CHECK (batch_standard_output > 0),
    shelf_life_hours NUMERIC(6, 2) NOT NULL CHECK (shelf_life_hours > 0),
    prep_time_minutes INT NOT NULL DEFAULT 15 CHECK (prep_time_minutes >= 0),
    storage_guide TEXT,
    standard_cost_per_unit NUMERIC(18, 4) DEFAULT 0 CHECK (standard_cost_per_unit >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

CREATE TRIGGER set_timestamp_semi_product BEFORE UPDATE ON semi_product FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_semi_product_active ON semi_product (is_active);

CREATE TABLE product_size (
    size_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    product_id INT NOT NULL REFERENCES product (product_id) ON DELETE CASCADE,
    size_name VARCHAR(50) NOT NULL,
    size_code VARCHAR(50) NOT NULL,
    extra_price NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (extra_price >= 0),
    ingredient_percentage INT NOT NULL DEFAULT 100 CHECK (ingredient_percentage >= 0),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

CREATE TRIGGER set_timestamp_product_size BEFORE UPDATE ON product_size FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_product_size_product ON product_size (product_id);

CREATE TABLE recipe (
    recipe_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    recipe_code VARCHAR(50) NOT NULL UNIQUE,
    target_type VARCHAR(20) NOT NULL CHECK (
        target_type IN ('PRODUCT', 'semiProduct')
    ),
    product_id INT DEFAULT NULL REFERENCES product (product_id) ON DELETE CASCADE,
    semi_product_id INT DEFAULT NULL REFERENCES semi_product (semi_product_id) ON DELETE CASCADE,
    note TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    CONSTRAINT chk_recipe_target CHECK (
        (
            target_type = 'PRODUCT'
            AND product_id IS NOT NULL
            AND semi_product_id IS NULL
        )
        OR (
            target_type = 'semiProduct'
            AND semi_product_id IS NOT NULL
            AND product_id IS NULL
        )
    ),
    CONSTRAINT uq_recipe_product UNIQUE (product_id),
    CONSTRAINT uq_recipe_semi_product UNIQUE (semi_product_id)
);

CREATE TRIGGER set_timestamp_recipe BEFORE UPDATE ON recipe FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_recipe_target ON recipe (
    target_type,
    product_id,
    semi_product_id
);

CREATE UNIQUE INDEX uq_active_recipe_product ON recipe (product_id)
WHERE
    is_active = TRUE
    AND product_id IS NOT NULL;

CREATE UNIQUE INDEX uq_active_recipe_semi_product ON recipe (semi_product_id)
WHERE
    is_active = TRUE
    AND semi_product_id IS NOT NULL;

CREATE TABLE recipe_detail (
    recipe_detail_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    recipe_id INT NOT NULL REFERENCES recipe (recipe_id) ON DELETE CASCADE,
    component_type VARCHAR(20) NOT NULL CHECK (
        component_type IN ('INGREDIENT', 'semiProduct')
    ),
    ingredient_id INT DEFAULT NULL REFERENCES ingredient (ingredient_id) ON DELETE RESTRICT,
    component_semi_product_id INT DEFAULT NULL REFERENCES semi_product (semi_product_id) ON DELETE RESTRICT,
    quantity NUMERIC(10, 4) NOT NULL CHECK (quantity > 0),
    loss_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0.00 CHECK (
        loss_percentage >= 0
        AND loss_percentage <= 100
    ),
    is_optional BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_recipe_component CHECK (
        (
            component_type = 'INGREDIENT'
            AND ingredient_id IS NOT NULL
            AND component_semi_product_id IS NULL
        )
        OR (
            component_type = 'semiProduct'
            AND component_semi_product_id IS NOT NULL
            AND ingredient_id IS NULL
        )
    )
);

CREATE TRIGGER set_timestamp_recipe_detail BEFORE UPDATE ON recipe_detail FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_recipe_detail_lookup ON recipe_detail (recipe_id, component_type);

CREATE TABLE semi_product_batch (
    batch_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    batch_code VARCHAR(50) NOT NULL UNIQUE,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    shift_id INT REFERENCES work_shift (shift_id) ON DELETE SET NULL,
    semi_product_id INT NOT NULL REFERENCES semi_product (semi_product_id) ON DELETE RESTRICT,
    cooked_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    batch_count NUMERIC(4, 2) NOT NULL DEFAULT 1.00 CHECK (batch_count > 0),
    actual_produced_quantity NUMERIC(10, 2) NOT NULL CHECK (actual_produced_quantity >= 0),
    remaining_quantity NUMERIC(10, 2) NOT NULL CHECK (
        remaining_quantity >= 0
        AND remaining_quantity <= actual_produced_quantity
    ),
    cooked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    total_cost NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (total_cost >= 0),
    unit_cost NUMERIC(18, 4) GENERATED ALWAYS AS (
        CASE
            WHEN actual_produced_quantity > 0 THEN total_cost / actual_produced_quantity
            ELSE 0
        END
    ) STORED,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (
        status IN (
            'ACTIVE',
            'DEPLETED',
            'EXPIRED',
            'DISPOSED'
        )
    ),
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_semi_product_batch BEFORE UPDATE ON semi_product_batch FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_semi_batch_active ON semi_product_batch (
    branch_id,
    semi_product_id,
    status,
    expires_at
);

-- ==============================================================================
-- 5.1. BẢNG MỞ RỘNG: NHÀ CUNG CẤP CUNG ỨNG NGUYÊN LIỆU & SẢN PHẨM (SUPPLIER_ITEM)
-- ==============================================================================

CREATE TABLE supplier_item (
    supplier_item_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    supplier_id INT NOT NULL REFERENCES supplier (supplier_id) ON DELETE CASCADE,
    item_type VARCHAR(20) NOT NULL CHECK (item_type IN ('INGREDIENT', 'PRODUCT')),
    ingredient_id INT DEFAULT NULL REFERENCES ingredient (ingredient_id) ON DELETE CASCADE,
    product_id INT DEFAULT NULL REFERENCES product (product_id) ON DELETE CASCADE,
    unit_cost NUMERIC(18, 2) NOT NULL CHECK (unit_cost >= 0),
    effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    CONSTRAINT chk_supplier_item_target CHECK (
        (item_type = 'INGREDIENT' AND ingredient_id IS NOT NULL AND product_id IS NULL) OR
        (item_type = 'PRODUCT' AND product_id IS NOT NULL AND ingredient_id IS NULL)
    ),
    CONSTRAINT uq_supplier_ingredient UNIQUE (supplier_id, ingredient_id),
    CONSTRAINT uq_supplier_product UNIQUE (supplier_id, product_id)
);

CREATE TRIGGER set_timestamp_supplier_item BEFORE UPDATE ON supplier_item FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_supplier_item_lookup ON supplier_item (supplier_id, item_type);

CREATE TABLE topping (
    topping_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    topping_code VARCHAR(50) NOT NULL UNIQUE,
    topping_name VARCHAR(100) NOT NULL,
    price NUMERIC(18, 2) NOT NULL CHECK (price >= 0),
    image_url TEXT DEFAULT NULL,
    item_type VARCHAR(20) NOT NULL CHECK (
        item_type IN ('semiProduct', 'INGREDIENT')
    ),
    semi_product_id INT DEFAULT NULL REFERENCES semi_product (semi_product_id) ON DELETE SET NULL,
    ingredient_id INT DEFAULT NULL REFERENCES ingredient (ingredient_id) ON DELETE SET NULL,
    standard_quantity NUMERIC(10, 2) NOT NULL CHECK (standard_quantity > 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    CONSTRAINT chk_topping_item_source CHECK (
        (
            item_type = 'semiProduct'
            AND semi_product_id IS NOT NULL
            AND ingredient_id IS NULL
        )
        OR (
            item_type = 'INGREDIENT'
            AND ingredient_id IS NOT NULL
            AND semi_product_id IS NULL
        )
    )
);

CREATE TRIGGER set_timestamp_topping BEFORE UPDATE ON topping FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_topping_active ON topping (is_active);

CREATE TABLE product_allowed_topping (
    product_id INT NOT NULL REFERENCES product (product_id) ON DELETE CASCADE,
    topping_id INT NOT NULL REFERENCES topping (topping_id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_product_topping PRIMARY KEY (product_id, topping_id)
);

CREATE INDEX idx_product_allowed_topping ON product_allowed_topping (product_id, topping_id);

-- ==============================================================================
-- 6. NHÓM QUẢN LÝ KHO ĐA CHI NHÁNH & TỒN QUẦY BAR
-- ==============================================================================

CREATE TABLE inventory_import_ticket (
    ticket_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_code VARCHAR(50) NOT NULL UNIQUE,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    import_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    employee_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    confirmed_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    supplier_id INT REFERENCES supplier (supplier_id) ON DELETE SET NULL,
    shift_id INT REFERENCES work_shift (shift_id) ON DELETE SET NULL,
    supplier_name_snapshot VARCHAR(255) NOT NULL,
    employee_name_snapshot VARCHAR(100),
    total_amount NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    is_opening_stock BOOLEAN NOT NULL DEFAULT FALSE,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'UNPAID' CHECK (
        payment_status IN (
            'UNPAID',
            'partiallyPaid',
            'PAID'
        )
    ),
    processing_status VARCHAR(50) NOT NULL DEFAULT 'completed' CHECK (
        processing_status IN (
            'draft',
            'pending',
            'completed',
            'cancelled'
        )
    ),
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_inventory_import BEFORE UPDATE ON inventory_import_ticket FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_import_ticket_branch_date ON inventory_import_ticket (branch_id, import_time DESC);

CREATE TABLE inventory_batch (
    batch_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    batch_code VARCHAR(50) NOT NULL UNIQUE,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    ticket_id INT DEFAULT NULL REFERENCES inventory_import_ticket (ticket_id) ON DELETE CASCADE,
    source_transfer_detail_id INT DEFAULT NULL,
    item_type VARCHAR(20) NOT NULL CHECK (
        item_type IN ('PRODUCT', 'INGREDIENT')
    ),
    product_id INT DEFAULT NULL REFERENCES product (product_id) ON DELETE SET NULL,
    ingredient_id INT DEFAULT NULL REFERENCES ingredient (ingredient_id) ON DELETE SET NULL,
    item_name_snapshot VARCHAR(255) NOT NULL,
    item_unit_snapshot VARCHAR(20) NOT NULL,
    quantity NUMERIC(10, 2) NOT NULL CHECK (quantity >= 0),
    remaining_quantity NUMERIC(10, 2) NOT NULL CHECK (
        remaining_quantity >= 0
        AND remaining_quantity <= quantity
    ),
    import_date DATE NOT NULL,
    manufactured_date DATE,
    expiry_date DATE NOT NULL,
    unit_cost NUMERIC(18, 2) NOT NULL CHECK (unit_cost >= 0),
    processing_status VARCHAR(50) NOT NULL DEFAULT 'active' CHECK (
        processing_status IN (
            'active',
            'expired',
            'disposed',
            'depleted'
        )
    ),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    CONSTRAINT chk_batch_item_target CHECK (
        (
            item_type = 'PRODUCT'
            AND product_id IS NOT NULL
            AND ingredient_id IS NULL
        )
        OR (
            item_type = 'INGREDIENT'
            AND ingredient_id IS NOT NULL
            AND product_id IS NULL
        )
    ),
    CONSTRAINT chk_inventory_batch_origin CHECK (
        (ticket_id IS NOT NULL AND source_transfer_detail_id IS NULL) OR
        (ticket_id IS NULL AND source_transfer_detail_id IS NOT NULL)
    )
);

CREATE TRIGGER set_timestamp_inventory_batch BEFORE UPDATE ON inventory_batch FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_batch_inventory_lookup ON inventory_batch (
    branch_id,
    item_type,
    product_id,
    ingredient_id,
    expiry_date
);

CREATE TABLE counter_inventory (
    counter_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    source_batch_id INT NOT NULL REFERENCES inventory_batch (batch_id) ON DELETE RESTRICT,
    item_type VARCHAR(20) NOT NULL CHECK (item_type IN ('PRODUCT', 'INGREDIENT')),
    product_id INT DEFAULT NULL REFERENCES product (product_id) ON DELETE SET NULL,
    ingredient_id INT DEFAULT NULL REFERENCES ingredient (ingredient_id) ON DELETE SET NULL,
    batch_code VARCHAR(50) NOT NULL,
    expiry_date DATE NOT NULL,
    exported_quantity NUMERIC(10, 2) NOT NULL CHECK (exported_quantity > 0),
    remaining_quantity NUMERIC(10, 2) NOT NULL CHECK (remaining_quantity >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (
        status IN ('ACTIVE', 'DEPLETED', 'DISPOSED')
    ),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_counter_target CHECK (
        (item_type = 'PRODUCT' AND product_id IS NOT NULL AND ingredient_id IS NULL) OR
        (item_type = 'INGREDIENT' AND ingredient_id IS NOT NULL AND product_id IS NULL)
    )
);

CREATE TRIGGER set_timestamp_counter_inventory BEFORE UPDATE ON counter_inventory FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_counter_fefo ON counter_inventory (branch_id, product_id, ingredient_id, expiry_date)
WHERE status = 'ACTIVE' AND remaining_quantity > 0;

CREATE TABLE semi_product_batch_consumption (
    consumption_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    batch_id INT NOT NULL REFERENCES semi_product_batch (batch_id) ON DELETE RESTRICT,
    recipe_detail_id INT REFERENCES recipe_detail (recipe_detail_id) ON DELETE SET NULL,
    component_type VARCHAR(20) NOT NULL CHECK (component_type IN ('INGREDIENT', 'semiProduct')),
    ingredient_id INT DEFAULT NULL REFERENCES ingredient (ingredient_id) ON DELETE RESTRICT,
    component_semi_product_id INT DEFAULT NULL REFERENCES semi_product (semi_product_id) ON DELETE RESTRICT,
    component_name_snapshot VARCHAR(255) NOT NULL,
    component_unit_snapshot VARCHAR(20) NOT NULL,
    counter_id INT DEFAULT NULL REFERENCES counter_inventory (counter_id) ON DELETE RESTRICT,
    source_semi_batch_id INT DEFAULT NULL REFERENCES semi_product_batch (batch_id) ON DELETE RESTRICT,
    quantity NUMERIC(10, 4) NOT NULL CHECK (quantity > 0),
    unit_cost NUMERIC(18, 4) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
    reversed_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    reversal_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_semi_batch_consumption_source CHECK (
        (
            component_type = 'INGREDIENT'
            AND ingredient_id IS NOT NULL
            AND component_semi_product_id IS NULL
            AND counter_id IS NOT NULL
            AND source_semi_batch_id IS NULL
        )
        OR (
            component_type = 'semiProduct'
            AND ingredient_id IS NULL
            AND component_semi_product_id IS NOT NULL
            AND counter_id IS NULL
            AND source_semi_batch_id IS NOT NULL
        )
    )
);

CREATE INDEX idx_semi_batch_consumption_batch
    ON semi_product_batch_consumption (batch_id, reversed_at);

CREATE TABLE inventory_transfer_ticket (
    transfer_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    transfer_code VARCHAR(50) NOT NULL UNIQUE,
    from_branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    to_branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    created_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    received_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    from_branch_name_snapshot VARCHAR(255),
    to_branch_name_snapshot VARCHAR(255),
    transfer_status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (
        transfer_status IN (
            'pending',
            'inTransit',
            'completed',
            'cancelled'
        )
    ),
    dispatched_at TIMESTAMP WITH TIME ZONE,
    received_at TIMESTAMP WITH TIME ZONE,
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_inventory_transfer BEFORE UPDATE ON inventory_transfer_ticket FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE inventory_transfer_detail (
    transfer_detail_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    transfer_id INT NOT NULL REFERENCES inventory_transfer_ticket (transfer_id) ON DELETE CASCADE,
    batch_id INT NOT NULL REFERENCES inventory_batch (batch_id) ON DELETE RESTRICT,
    quantity NUMERIC(10, 2) NOT NULL CHECK (quantity > 0),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE inventory_batch
    ADD CONSTRAINT fk_inventory_batch_source_transfer_detail
    FOREIGN KEY (source_transfer_detail_id)
    REFERENCES inventory_transfer_detail (transfer_detail_id)
    ON DELETE RESTRICT;

CREATE UNIQUE INDEX uq_inventory_batch_source_transfer_detail
    ON inventory_batch (source_transfer_detail_id)
    WHERE source_transfer_detail_id IS NOT NULL;

-- ==============================================================================
-- 7. NHÓM BÁN HÀNG (POS, INVOICE & CHI TIẾT ĐÁ/ĐƯỜNG/TOPPING)
-- ==============================================================================

CREATE TABLE invoice (
    invoice_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    invoice_code VARCHAR(50) NOT NULL UNIQUE,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    shift_id INT REFERENCES work_shift (shift_id) ON DELETE SET NULL,
    employee_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    customer_id INT REFERENCES customer (customer_id) ON DELETE SET NULL,
    promotion_id INT DEFAULT NULL REFERENCES promotion (promotion_id) ON DELETE SET NULL,
    branch_name_snapshot VARCHAR(255) NOT NULL,
    employee_code_snapshot VARCHAR(50),
    employee_name_snapshot VARCHAR(100),
    customer_code_snapshot VARCHAR(50),
    customer_name_snapshot VARCHAR(100),
    customer_phone_snapshot VARCHAR(20),
    customer_tier_name_snapshot VARCHAR(50),
    promotion_code_snapshot VARCHAR(50) DEFAULT NULL,
    promotion_name_snapshot VARCHAR(255) DEFAULT NULL,
    applied_discount_source VARCHAR(30) DEFAULT 'NONE' CHECK (
        applied_discount_source IN (
            'NONE',
            'promotionAuto',
            'promotionVoucher',
            'customerTier',
            'manualOverride'
        )
    ),
    total_amount NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    discount_amount NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    final_amount NUMERIC(18, 2) GENERATED ALWAYS AS (
        total_amount - discount_amount
    ) STORED,
    manual_discount_reason TEXT,
    payment_method VARCHAR(50) NOT NULL DEFAULT 'CASH' CHECK (
        payment_method IN (
            'CASH',
            'bankTransfer',
            'SPLIT'
        )
    ),
    cash_received NUMERIC(18, 2) DEFAULT 0 CHECK (cash_received >= 0),
    change_amount NUMERIC(18, 2) DEFAULT 0 CHECK (change_amount >= 0),
    cancel_reason TEXT,
    cancelled_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    cancelled_by_name_snapshot VARCHAR(100),
    inventory_deduction_recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    processing_status VARCHAR(50) NOT NULL DEFAULT 'paid' CHECK (
        processing_status IN ('paid', 'cancelled')
    ),
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_invoice BEFORE UPDATE ON invoice FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_invoice_branch_created ON invoice (branch_id, created_at DESC);

CREATE INDEX idx_invoice_shift ON invoice (shift_id);

CREATE INDEX idx_invoice_employee_code ON invoice (employee_code_snapshot);

CREATE TABLE invoice_detail (
    detail_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    invoice_id INT NOT NULL REFERENCES invoice (invoice_id) ON DELETE CASCADE,
    product_id INT REFERENCES product (product_id) ON DELETE SET NULL,
    product_code VARCHAR(50) NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    size_id INT REFERENCES product_size (size_id) ON DELETE SET NULL,
    size_name VARCHAR(50) NOT NULL DEFAULT 'Standard',
    ice_percentage INT NOT NULL DEFAULT 100 CHECK (
        ice_percentage IN (0, 30, 50, 70, 100, 120)
    ),
    sugar_percentage INT NOT NULL DEFAULT 100 CHECK (
        sugar_percentage IN (0, 30, 50, 70, 100)
    ),
    extra_price NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (extra_price >= 0),
    unit_price NUMERIC(18, 2) NOT NULL CHECK (unit_price >= 0),
    quantity INT NOT NULL CHECK (quantity > 0),
    subtotal NUMERIC(18, 2) GENERATED ALWAYS AS (
        (unit_price + extra_price) * quantity
    ) STORED,
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_invoice_detail_invoice ON invoice_detail (invoice_id);

CREATE TABLE invoice_detail_topping (
    detail_topping_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    detail_id INT NOT NULL REFERENCES invoice_detail (detail_id) ON DELETE CASCADE,
    topping_id INT REFERENCES topping (topping_id) ON DELETE SET NULL,
    topping_name_snapshot VARCHAR(100) NOT NULL,
    quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price NUMERIC(18, 2) NOT NULL CHECK (unit_price >= 0),
    subtotal NUMERIC(18, 2) GENERATED ALWAYS AS (unit_price * quantity) STORED,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE invoice_inventory_deduction (
    deduction_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    invoice_id INT NOT NULL REFERENCES invoice (invoice_id) ON DELETE CASCADE,
    counter_id INT DEFAULT NULL REFERENCES counter_inventory (counter_id) ON DELETE RESTRICT,
    semi_product_batch_id INT DEFAULT NULL REFERENCES semi_product_batch (batch_id) ON DELETE RESTRICT,
    quantity NUMERIC(10, 2) NOT NULL CHECK (quantity > 0),
    reversed_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_invoice_inventory_deduction_source CHECK (
        (counter_id IS NOT NULL AND semi_product_batch_id IS NULL) OR
        (counter_id IS NULL AND semi_product_batch_id IS NOT NULL)
    )
);

CREATE INDEX idx_invoice_inventory_deduction_invoice
    ON invoice_inventory_deduction (invoice_id, reversed_at);

CREATE INDEX idx_invoice_detail_topping ON invoice_detail_topping (detail_id);

-- ==============================================================================
-- 8. NHÓM HỦY KHO & ĐỔ VỠ (DISPOSAL)
-- ==============================================================================

CREATE TABLE inventory_disposal_ticket (
    ticket_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_code VARCHAR(50) NOT NULL UNIQUE,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    disposal_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    employee_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    created_by_role VARCHAR(50) NOT NULL DEFAULT 'STAFF',
    confirmed_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    supplier_id INT DEFAULT NULL REFERENCES supplier (supplier_id) ON DELETE SET NULL,
    shift_id INT REFERENCES work_shift (shift_id) ON DELETE SET NULL,
    inventory_scope VARCHAR(20) NOT NULL DEFAULT 'BRANCH' CHECK (
        inventory_scope IN ('BRANCH', 'COUNTER')
    ),
    reason TEXT,
    evidence_image_url TEXT,
    note TEXT,
    total_amount NUMERIC(18, 2) NOT NULL DEFAULT 0,
    processing_status VARCHAR(50) NOT NULL DEFAULT 'completed' CHECK (
        processing_status IN (
            'pending',
            'recordedWarning',
            'completed',
            'cancelled'
        )
    ),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_disposal BEFORE UPDATE ON inventory_disposal_ticket FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE inventory_disposal_detail (
    detail_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_id INT NOT NULL REFERENCES inventory_disposal_ticket (ticket_id) ON DELETE CASCADE,
    batch_id INT NOT NULL REFERENCES inventory_batch (batch_id) ON DELETE RESTRICT,
    counter_id INT DEFAULT NULL REFERENCES counter_inventory (counter_id) ON DELETE RESTRICT,
    quantity NUMERIC(10, 2) NOT NULL CHECK (quantity > 0),
    unit_cost NUMERIC(18, 2) NOT NULL CHECK (unit_cost >= 0),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_inventory_disposal_detail_counter ON inventory_disposal_detail (counter_id)
WHERE counter_id IS NOT NULL;

-- ==============================================================================
-- 9. NHÓM KIỂM KÊ KHO (AUDIT - KHO TỔNG, CHI NHÁNH & QUẦY BAR)
-- ==============================================================================

CREATE TABLE inventory_audit_ticket (
    ticket_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_code VARCHAR(50) NOT NULL UNIQUE,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    audit_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    shift_id INT REFERENCES work_shift (shift_id) ON DELETE SET NULL,
    employee_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    confirmed_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    note TEXT,
    processing_status VARCHAR(50) NOT NULL DEFAULT 'completed' CHECK (
        processing_status IN (
            'draft',
            'pending',
            'completed',
            'cancelled'
        )
    ),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_audit BEFORE UPDATE ON inventory_audit_ticket FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE inventory_audit_detail (
    detail_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_id INT NOT NULL REFERENCES inventory_audit_ticket (ticket_id) ON DELETE CASCADE,
    batch_id INT NOT NULL REFERENCES inventory_batch (batch_id) ON DELETE RESTRICT,
    book_quantity NUMERIC(10, 2) NOT NULL CHECK (book_quantity >= 0),
    physical_quantity NUMERIC(10, 2) CHECK (physical_quantity >= 0),
    difference_quantity NUMERIC(10, 2) GENERATED ALWAYS AS (
        physical_quantity - book_quantity
    ) STORED,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE counter_inventory_audit_ticket (
    ticket_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_code VARCHAR(50) NOT NULL UNIQUE,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    audit_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    employee_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    confirmed_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    note TEXT,
    processing_status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (
        processing_status IN ('draft', 'pending', 'completed', 'cancelled')
    ),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_counter_inventory_audit BEFORE UPDATE ON counter_inventory_audit_ticket FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE counter_inventory_audit_detail (
    detail_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_id INT NOT NULL REFERENCES counter_inventory_audit_ticket (ticket_id) ON DELETE CASCADE,
    counter_id INT NOT NULL REFERENCES counter_inventory (counter_id) ON DELETE RESTRICT,
    item_name_snapshot VARCHAR(255) NOT NULL,
    item_unit_snapshot VARCHAR(20) NOT NULL,
    book_quantity NUMERIC(10, 2) NOT NULL CHECK (book_quantity >= 0),
    physical_quantity NUMERIC(10, 2) CHECK (physical_quantity >= 0),
    difference_quantity NUMERIC(10, 2) GENERATED ALWAYS AS (
        physical_quantity - book_quantity
    ) STORED,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_counter_inventory_audit_detail UNIQUE (ticket_id, counter_id)
);

CREATE INDEX idx_counter_inventory_audit_branch_time
    ON counter_inventory_audit_ticket (branch_id, audit_time DESC);

CREATE INDEX idx_counter_inventory_audit_detail_counter
    ON counter_inventory_audit_detail (counter_id);

-- ==============================================================================
-- 10. NHÓM CHI PHÍ VẬN HÀNH & RÚT KÉT (OPEX & OWNER WITHDRAWAL)
-- ==============================================================================

CREATE TABLE operating_expense (
    expense_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    expense_code VARCHAR(50) NOT NULL UNIQUE,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    shift_id INT DEFAULT NULL REFERENCES work_shift (shift_id) ON DELETE SET NULL,
    paid_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    paid_by_name_snapshot VARCHAR(100),
    expense_category VARCHAR(50) NOT NULL CHECK (
        expense_category IN (
            'RENT',
            'ELECTRICITY',
            'WATER',
            'INTERNET',
            'MARKETING',
            'MAINTENANCE',
            'lossWaste',
            'ownerWithdrawal',
            'OTHER'
        )
    ),
    title VARCHAR(255) NOT NULL,
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    amount NUMERIC(18, 2) NOT NULL CHECK (amount > 0),
    payment_method VARCHAR(50) NOT NULL DEFAULT 'CASH' CHECK (
        payment_method IN ('CASH', 'bankTransfer')
    ),
    is_deducted_from_shift_till BOOLEAN NOT NULL DEFAULT TRUE,
    note TEXT,
    approval_status VARCHAR(20) NOT NULL DEFAULT 'APPROVED',
    created_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    created_by_name_snapshot VARCHAR(100),
    reviewed_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    reviewed_by_name_snapshot VARCHAR(100),
    reviewed_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    rejection_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    CONSTRAINT chk_operating_expense_approval_status
        CHECK (approval_status IN ('PENDING', 'APPROVED', 'REJECTED'))
);

CREATE TRIGGER set_timestamp_operating_expense BEFORE UPDATE ON operating_expense FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_expense_branch_date ON operating_expense (branch_id, expense_date DESC);

CREATE INDEX idx_expense_shift ON operating_expense (shift_id);

CREATE INDEX idx_expense_approval_branch ON operating_expense (branch_id, approval_status, expense_date DESC)
WHERE deleted_at IS NULL;

-- ==============================================================================
-- 11. NHÓM NHẬT KÝ KIỂM TOÁN HỆ THỐNG TOÀN CHUỖI (AUDIT TRAIL LOG)
-- ==============================================================================

CREATE TABLE system_audit_log (
    log_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    branch_id INT REFERENCES branch (branch_id) ON DELETE SET NULL,
    employee_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    action_type VARCHAR(50) NOT NULL,
    risk_level VARCHAR(20) NOT NULL DEFAULT 'INFO' CHECK (
        risk_level IN ('INFO', 'WARNING', 'DANGER')
    ),
    entity_name VARCHAR(50),
    record_id VARCHAR(50),
    description TEXT NOT NULL,
    metadata_json JSONB,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_log_branch_created ON system_audit_log (branch_id, created_at DESC);

CREATE INDEX idx_audit_log_risk ON system_audit_log (risk_level);

-- ==============================================================================
-- 12. SEED DATA MẪU KHỞI TẠO TOÀN HỆ THỐNG (CHUẨN 2 CHI NHÁNH DĨ AN & QUẬN 5)
-- ==============================================================================

-- 12.1. Roles & Branches
INSERT INTO role (role_code, role_name, allowed_platform) VALUES
('ADMIN', 'Chủ chuỗi / Quản trị viên', 'ADMIN'),
('MANAGER', 'Quản lý cửa hàng', 'ADMIN'),
('STAFF', 'Nhân viên POS', 'POS');

INSERT INTO branch (branch_code, branch_name, phone_number, address, is_central_hub, is_active) VALUES
('CN-DITAN', 'BrewLite Dĩ An', '0901234567', 'Đường N1, Dĩ An, Bình Dương', TRUE, TRUE),
('CN-Q5', 'BrewLite Quận 5', '0907654321', '280 An Dương Vương, Quận 5, TP.HCM', FALSE, TRUE);

-- 12.2. Employees & Users
INSERT INTO employee (employee_code, role_id, branch_id, full_name, gender, dob, phone_number, pin_code) VALUES
('NV-ADMIN', 1, 1, 'Nguyễn Hoài Bảo', 'male', '2006-01-04', '0988888888', '$2b$10$qHuUrc0d38MZpCoY7Gscfev5VyyvUXe7E2Vv7dVdT7o1s4PeZV51.'),
('NV-MANAGER-DIAN', 2, 1, 'Quản Lý Dĩ An', 'male', '1995-05-10', '0911111111', '$2b$10$S7ULFhmDrn2LZjtlQOoKG.nUVa1Fkv7g5XtGfNIaVPtSr2dXfuUfC'),
('NV-CASHIER-01', 3, 1, 'Thu Ngân Dĩ An 01', 'female', '2002-08-15', '0922222222', '$2b$10$SIIi4JOVEocA.EF3wYMBwu362y3c1yPG.ynx8Llm/GWqyR52sOh6K'),
('NV-MANAGER-Q5', 2, 2, 'Trần Minh Khoa', 'male', '1993-04-12', '0933333333', '$2b$10$0/i6jQR0Y5kRycSIzTGV0ecVg84ETEvTKejrFD6q35SdnwroyPyXS'),
('NV-CASHIER-02', 3, 1, 'Lê Thị Ngọc Hân', 'female', '2001-09-03', '0977777777', '$2b$10$f1iq.ZaB7XWvhLMUIdzmC.qGFvzzDXImWl8TmFs.YMB6x2vLWLiPy'),
('NV-BARISTA-01', 3, 1, 'Phạm Quốc Việt', 'male', '1999-12-20', '0955555555', '$2b$10$awj//8bpx/Gczc7cD4inaujcfBonoNhtMnJSrm2FhALbv7WAP9852'),
('NV-CASHIER-Q5-01', 3, 2, 'Võ Thị Mai Anh', 'female', '2000-06-15', '0944444444', '$2b$12$EVD49f0hc9TF/yASmw7QiuqC84e0qKMtSGcIq8q7Tuddt2u7oGgSW'),
('NV-BARISTA-Q5-01', 3, 2, 'Đặng Hữu Phúc', 'male', '1998-02-27', '0966666666', '$2b$10$9yR74ypb64RnA3EZv/nRHu0Wgm/mrQ46FzJNbKzQZKBw2Vdg4xEZO'),
('NV-POS-DA-01', 3, 1, 'Nhân viên POS Dĩ An', 'other', '2000-01-01', '0999999999', '$2b$12$NcsLsGSS3eCYLuAG9M7mJO8lz/chYgXzxI14eGK3YBwpdHEHJHU.m');

INSERT INTO "user" (employee_id, role_id, username, password_hash, display_name) VALUES
(1, 1, 'admin', '$2b$12$NcsLsGSS3eCYLuAG9M7mJO8lz/chYgXzxI14eGK3YBwpdHEHJHU.m', 'Bảo Nguyễn (Admin)'),
(2, 2, 'quanli', '$2b$12$NcsLsGSS3eCYLuAG9M7mJO8lz/chYgXzxI14eGK3YBwpdHEHJHU.m', 'Quản Lý Dĩ An'),
(4, 2, 'manager_q5', '$2b$10$EpRmg7473M2g5VbI/n7W2OqYFz5G.k1/bI/N0Z090Z090Z090Z090', 'Quản Lý Quận 5');

-- 12.3. Categories & Products
INSERT INTO category (category_code, category_name) VALUES
('CAT-CF', 'Cà Phê'),
('CAT-TRA', 'Trà Trái Cây'),
('CAT-TRASUA', 'Trà Sữa'),
('CAT-DAXAY', 'Đá Xay'),
('CAT-BANH', 'Bánh & Snack'),
('CAT-NUOC', 'Nước Đóng Chai');

INSERT INTO product (product_code, product_name, category_id, price, product_type, unit, volume, image_url)
SELECT v.code, v.name, c.category_id, v.price, v.ptype, v.unit, v.volume, v.image_url
FROM (VALUES
    ('CF-MILK',         'Cà Phê Sữa Đậm Vị',         'CAT-CF',     29000, 'processed', 'ly',   NULL, 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600&auto=format&fit=crop&q=80'),
    ('TEA-PEACH',       'Trà Đào Cam Sả',            'CAT-TRA',    35000, 'processed', 'ly',   NULL, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600&auto=format&fit=crop&q=80'),
    ('CF-DEN',         'Cà Phê Đen Đá',             'CAT-CF',     25000, 'processed', 'ly',   NULL, 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600&auto=format&fit=crop&q=80'),
    ('CF-BACXIU',      'Bạc Xỉu',                   'CAT-CF',     32000, 'processed', 'ly',   NULL, 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=600&auto=format&fit=crop&q=80'),
    ('TEA-VAI',        'Trà Vải Hoa Hồng',          'CAT-TRA',    38000, 'processed', 'ly',   NULL, 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=600&auto=format&fit=crop&q=80'),
    ('TS-TRUYENTHONG', 'Trà Sữa Truyền Thống',      'CAT-TRASUA', 35000, 'processed', 'ly',   NULL, 'https://images.unsplash.com/photo-1558857563-b371033873b8?w=600&auto=format&fit=crop&q=80'),
    ('TS-MATCHA',      'Trà Sữa Matcha',            'CAT-TRASUA', 42000, 'processed', 'ly',   NULL, 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=600&auto=format&fit=crop&q=80'),
    ('DX-CHOCO',       'Chocolate Đá Xay',          'CAT-DAXAY',  49000, 'processed', 'ly',   NULL, 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600&auto=format&fit=crop&q=80'),
    ('BANH-CROISSANT', 'Bánh Croissant Bơ',         'CAT-BANH',   30000, 'packaged',  'cái',  NULL, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&auto=format&fit=crop&q=80'),
    ('BANH-TIRAMISU',  'Bánh Tiramisu',             'CAT-BANH',   45000, 'packaged',  'cái',  NULL, 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600&auto=format&fit=crop&q=80'),
    ('NUOC-SUOI',      'Nước Suối Đóng Chai 500ml', 'CAT-NUOC',   12000, 'packaged',  'chai', 500,  'https://images.unsplash.com/photo-1560023907-5f339617ea30?w=600&auto=format&fit=crop&q=80')
) AS v(code, name, cat_code, price, ptype, unit, volume, image_url)
JOIN category c ON c.category_code = v.cat_code;

INSERT INTO product_size (product_id, size_name, size_code, extra_price, ingredient_percentage)
SELECT p.product_id, v.size_name, v.size_code, v.extra, v.pct
FROM (VALUES
    ('CF-MILK',        'Vừa (M)', 'M', 0,    100), ('CF-MILK',        'Lớn (L)', 'L', 6000, 130),
    ('TEA-PEACH',      'Vừa (M)', 'M', 0,    100), ('TEA-PEACH',      'Lớn (L)', 'L', 8000, 130),
    ('CF-DEN',         'Vừa (M)', 'M', 0,    100), ('CF-DEN',         'Lớn (L)', 'L', 6000, 130),
    ('CF-BACXIU',      'Vừa (M)', 'M', 0,    100), ('CF-BACXIU',      'Lớn (L)', 'L', 6000, 130),
    ('TEA-VAI',        'Vừa (M)', 'M', 0,    100), ('TEA-VAI',        'Lớn (L)', 'L', 8000, 130),
    ('TS-TRUYENTHONG', 'Vừa (M)', 'M', 0,    100), ('TS-TRUYENTHONG', 'Lớn (L)', 'L', 6000, 130),
    ('TS-MATCHA',      'Vừa (M)', 'M', 0,    100), ('TS-MATCHA',      'Lớn (L)', 'L', 6000, 130),
    ('DX-CHOCO',       'Vừa (M)', 'M', 0,    100), ('DX-CHOCO',       'Lớn (L)', 'L', 8000, 130)
) AS v(pcode, size_name, size_code, extra, pct)
JOIN product p ON p.product_code = v.pcode;

-- 12.4. Ingredients & Semi Products
INSERT INTO ingredient (ingredient_code, ingredient_name, unit, default_unit_cost, loss_tolerance_percentage) VALUES
('ING-ROBUSTA',   'Hạt Cà Phê Robusta Nguyên Chất', 'g',  250.00, 5.00),
('ING-SUA-DAC',   'Sữa Đặc Vinamilk Phương Nam',   'g',  60.00,  5.00),
('ING-SIRO-DAO',  'Siro Đào Monin',                 'ml', 120.00, 5.00),
('ING-DUONG',     'Đường Cát Trắng',              'g',  22.00,  2.00),
('ING-TRA-DEN',   'Trà Đen Tân Cương',            'g',  180.00, 3.00),
('ING-SUA-TUOI',  'Sữa Tươi Không Đường',         'ml', 30.00,  3.00),
('ING-BOT-MATCHA','Bột Matcha Nhật',              'g',  900.00, 2.00),
('ING-BOT-CHOCO', 'Bột Chocolate',                'g',  300.00, 2.00),
('ING-KEM-BEO',   'Bột Kem Béo Thực Vật',         'g',  80.00,  2.00),
('ING-TRAI-DAO',  'Đào Ngâm Miếng',               'g',  100.00, 5.00),
('ING-CAM',       'Cam Tươi',                     'g',  40.00,  10.00),
('ING-SA',        'Sả Tươi',                      'g',  25.00,  10.00),
('ING-TRAN-CHAU', 'Trân Châu Đen Khô',            'g',  70.00,  2.00),
('ING-SIRO-VAI',  'Siro Vải',                     'ml', 130.00, 5.00),
('ING-VAI',       'Vải Ngâm',                     'g',  150.00, 5.00),
('ING-SIRO-HONG', 'Siro Hoa Hồng',                'ml', 180.00, 5.00),
('ING-LY-NHUA-M', 'Ly nhựa size M',               'cái', 600.00, 1.00),
('ING-LY-NHUA-L', 'Ly nhựa size L',               'cái', 800.00, 1.00),
('ING-NAP-LY',    'Nắp ly nhựa',                  'cái', 300.00, 1.00),
('ING-ONG-HUT',   'Ống hút nhựa',                 'cái', 150.00, 1.00),
('ING-KHAN-GIAY', 'Khăn giấy',                    'tờ',  100.00, 1.00),
('ING-TUI-MANG-VE','Túi mang đi',                  'cái', 500.00, 1.00),
('ING-MANG-EP',   'Màng ép miệng ly',             'cái', 200.00, 1.00);

INSERT INTO semi_product (semi_product_code, semi_product_name, output_unit, batch_standard_output, shelf_life_hours, prep_time_minutes, storage_guide, standard_cost_per_unit) VALUES
('BTP-COT-CF',     'Nước Cốt Cà Phê Ủ Lạnh',  'ml', 1000.00, 24.00, 30, 'Bảo quản ngăn mát 2-5°C, đậy kín',            180.00),
('BTP-TRA-DEN',    'Nước Cốt Trà Đen Ủ',      'ml', 2000.00, 12.00, 40, 'Bảo quản ngăn mát 2-5°C, đậy kín',            6.0000),
('BTP-TRAN-CHAU',  'Trân Châu Đen Nấu Sẵn',   'g',  1500.00, 6.00,  45, 'Ngâm siro đường, giữ ấm 40-50°C, dùng trong 6 giờ', 26.0000),
('BTP-SIRO-DUONG', 'Siro Đường Nấu',          'ml', 1000.00, 72.00, 20, 'Bảo quản ngăn mát, đậy kín',                   18.0000);

-- Công thức (đầu mục)
INSERT INTO recipe (recipe_code, target_type, product_id, note)
SELECT v.rc, 'PRODUCT', p.product_id, v.note
FROM (VALUES
    ('RCP-CF-MILK',   'CF-MILK',        'Định lượng cho size M'),
    ('RCP-TEA-PEACH', 'TEA-PEACH',      'Định lượng cho size M'),
    ('RCP-TEA-VAI',   'TEA-VAI',        'Định lượng cho size M'),
    ('RCP-CF-DEN',    'CF-DEN',         'Định lượng cho size M'),
    ('RCP-CF-BACXIU', 'CF-BACXIU',      'Định lượng cho size M'),
    ('RCP-TS-TT',     'TS-TRUYENTHONG', 'Định lượng cho size M'),
    ('RCP-TS-MATCHA', 'TS-MATCHA',      'Định lượng cho size M'),
    ('RCP-DX-CHOCO',  'DX-CHOCO',       'Định lượng cho size M')
) AS v(rc, pc, note)
JOIN product p ON p.product_code = v.pc;

INSERT INTO recipe (recipe_code, target_type, semi_product_id, note)
SELECT v.rc, 'semiProduct', s.semi_product_id, v.note
FROM (VALUES
    ('RCP-BTP-COT-CF',     'BTP-COT-CF',     'Ủ lạnh 12-16 giờ, tỉ lệ 700g cà phê / 1 lít'),
    ('RCP-BTP-TRA-DEN',    'BTP-TRA-DEN',    'Hãm 90°C trong 20 phút rồi làm lạnh'),
    ('RCP-BTP-TRAN-CHAU',  'BTP-TRAN-CHAU',  'Nấu 30 phút, ủ 15 phút, ngâm siro'),
    ('RCP-BTP-SIRO-DUONG', 'BTP-SIRO-DUONG', 'Nấu đường với nước tỉ lệ 1:1')
) AS v(rc, sc, note)
JOIN semi_product s ON s.semi_product_code = v.sc;

-- Chi tiết công thức: thành phần là NGUYÊN LIỆU
INSERT INTO recipe_detail (recipe_id, component_type, ingredient_id, quantity, loss_percentage, is_optional)
SELECT r.recipe_id, 'INGREDIENT', i.ingredient_id, v.qty, v.loss, v.opt
FROM (VALUES
    ('RCP-CF-MILK',        'ING-SUA-DAC',    25,  2.00, FALSE),
    ('RCP-TEA-PEACH',      'ING-SIRO-DAO',   30,  0.00, FALSE),
    ('RCP-TEA-PEACH',      'ING-TRAI-DAO',   40,  3.00, FALSE),
    ('RCP-TEA-PEACH',      'ING-CAM',        30,  5.00, FALSE),
    ('RCP-TEA-PEACH',      'ING-SA',         10,  5.00, FALSE),
    ('RCP-TEA-VAI',        'ING-SIRO-VAI',   20,  0.00, FALSE),
    ('RCP-TEA-VAI',        'ING-VAI',        40,  3.00, FALSE),
    ('RCP-TEA-VAI',        'ING-SIRO-HONG',  10,  0.00, FALSE),
    ('RCP-CF-BACXIU',      'ING-SUA-DAC',    30,  2.00, FALSE),
    ('RCP-CF-BACXIU',      'ING-SUA-TUOI',   80,  1.00, FALSE),
    ('RCP-TS-TT',          'ING-KEM-BEO',    25,  1.00, FALSE),
    ('RCP-TS-MATCHA',      'ING-BOT-MATCHA',  6,  1.00, FALSE),
    ('RCP-TS-MATCHA',      'ING-SUA-TUOI',  150,  1.00, FALSE),
    ('RCP-TS-MATCHA',      'ING-KEM-BEO',    20,  1.00, FALSE),
    ('RCP-DX-CHOCO',       'ING-BOT-CHOCO',  35,  1.00, FALSE),
    ('RCP-DX-CHOCO',       'ING-SUA-TUOI',  120,  1.00, FALSE),
    ('RCP-DX-CHOCO',       'ING-KEM-BEO',    15,  1.00, FALSE),
    ('RCP-BTP-COT-CF',     'ING-ROBUSTA',   700,  2.00, FALSE),
    ('RCP-BTP-TRA-DEN',    'ING-TRA-DEN',    60,  3.00, FALSE),
    ('RCP-BTP-TRAN-CHAU',  'ING-TRAN-CHAU', 500,  2.00, FALSE),
    ('RCP-BTP-TRAN-CHAU',  'ING-DUONG',     150,  1.00, FALSE),
    ('RCP-BTP-SIRO-DUONG', 'ING-DUONG',     800,  1.00, FALSE)
) AS v(rc, ic, qty, loss, opt)
JOIN recipe r     ON r.recipe_code     = v.rc
JOIN ingredient i ON i.ingredient_code = v.ic;

-- Chi tiết công thức: thành phần là BÁN THÀNH PHẨM
INSERT INTO recipe_detail (recipe_id, component_type, component_semi_product_id, quantity, loss_percentage, is_optional)
SELECT r.recipe_id, 'semiProduct', s.semi_product_id, v.qty, v.loss, v.opt
FROM (VALUES
    ('RCP-CF-MILK',   'BTP-COT-CF',     40, 0.00, FALSE),
    ('RCP-TEA-PEACH', 'BTP-TRA-DEN',   150, 0.00, FALSE),
    ('RCP-TEA-PEACH', 'BTP-SIRO-DUONG', 15, 0.00, FALSE),
    ('RCP-TEA-VAI',   'BTP-TRA-DEN',   150, 0.00, FALSE),
    ('RCP-TEA-VAI',   'BTP-SIRO-DUONG', 10, 0.00, FALSE),
    ('RCP-CF-DEN',    'BTP-COT-CF',     60, 0.00, FALSE),
    ('RCP-CF-DEN',    'BTP-SIRO-DUONG', 10, 0.00, TRUE),
    ('RCP-CF-BACXIU', 'BTP-COT-CF',     30, 0.00, FALSE),
    ('RCP-TS-TT',     'BTP-TRA-DEN',   180, 0.00, FALSE),
    ('RCP-TS-TT',     'BTP-SIRO-DUONG', 20, 0.00, FALSE),
    ('RCP-TS-MATCHA', 'BTP-SIRO-DUONG', 20, 0.00, FALSE)
) AS v(rc, sc, qty, loss, opt)
JOIN recipe r        ON r.recipe_code        = v.rc
JOIN semi_product s  ON s.semi_product_code  = v.sc;

-- Topping
INSERT INTO topping (topping_code, topping_name, price, item_type, semi_product_id, ingredient_id, standard_quantity)
SELECT 
    v.code, 
    v.name, 
    v.price, 
    v.itype, 
    s.semi_product_id, 
    i.ingredient_id, 
    v.qty
FROM (VALUES
    ('TOP-TRANCHAU',  'Trân Châu Đen',      7000,  'semiProduct', 'BTP-TRAN-CHAU', NULL,          40.00),
    ('TOP-SHOT',      'Extra Shot Cà Phê',  8000,  'semiProduct', 'BTP-COT-CF',    NULL,          30.00),
    ('TOP-KEMCHEESE', 'Kem Cheese',         10000, 'INGREDIENT',  NULL,            'ING-KEM-BEO', 30.00),
    ('TOP-TRAIDAO',   'Đào Miếng',          8000,  'INGREDIENT',  NULL,            'ING-TRAI-DAO',40.00)
) AS v(code, name, price, itype, semi_code, ing_code, qty)
LEFT JOIN semi_product s ON s.semi_product_code = v.semi_code AND v.itype = 'semiProduct'
LEFT JOIN ingredient   i ON i.ingredient_code   = v.ing_code  AND v.itype = 'INGREDIENT';

INSERT INTO product_allowed_topping (product_id, topping_id)
SELECT p.product_id, t.topping_id
FROM (VALUES
    ('TS-TRUYENTHONG','TOP-TRANCHAU'), ('TS-TRUYENTHONG','TOP-KEMCHEESE'),
    ('TS-MATCHA','TOP-TRANCHAU'),      ('TS-MATCHA','TOP-KEMCHEESE'),
    ('TEA-PEACH','TOP-TRANCHAU'),      ('TEA-PEACH','TOP-TRAIDAO'),
    ('TEA-VAI','TOP-TRANCHAU'),        ('TEA-VAI','TOP-TRAIDAO'),
    ('CF-MILK','TOP-SHOT'),            ('CF-MILK','TOP-KEMCHEESE'),
    ('CF-DEN','TOP-SHOT'),
    ('CF-BACXIU','TOP-SHOT'),
    ('DX-CHOCO','TOP-KEMCHEESE'),      ('DX-CHOCO','TOP-TRANCHAU')
) AS v(pc, tc)
JOIN product p ON p.product_code = v.pc
JOIN topping t ON t.topping_code = v.tc;

-- 12.5. Suppliers & Thresholds
INSERT INTO supplier (supplier_code, supplier_name, phone_number, contact_person, email, bank_account_number, bank_name, address) VALUES
('NCC-CAPHE',       'Công ty TNHH Cà Phê Cao Nguyên Xanh',          '02838111111', 'Nguyễn Văn Thành', 'sales@caphexanh.example.com',   '1900000000011', 'Vietcombank', 'KCN Tân Bình, TP.HCM'),
('NCC-VINAMILK-DL', 'Đại Lý Sữa Phương Nam',                        '02838222222', 'Trần Thị Hoa',     'order@suaphuongnam.example.com','1900000000022', 'ACB',         '45 Lý Thường Kiệt, Quận 10, TP.HCM'),
('NCC-ACHAU',       'Công ty TNHH Nguyên Liệu Pha Chế Á Châu',      '02838333333', 'Lê Quốc Dũng',     'info@nlpcachau.example.com',    '1900000000033', 'Techcombank', '120 Hậu Giang, Quận 6, TP.HCM'),
('NCC-MONIN',       'Đại Lý Siro Monin Việt Nam',                   '02838444444', 'Phạm Thu Hà',      'monin@daily.example.com',       '1900000000044', 'BIDV',        '88 Nguyễn Thị Minh Khai, Quận 3, TP.HCM'),
('NCC-TRAICAY',     'Cửa Hàng Trái Cây Tươi Chợ Lớn',              '0903000055',   'Chị Lan',          NULL,                            NULL,            NULL,          'Chợ Bình Tây, Quận 6, TP.HCM'),
('NCC-BAOBI',       'Nhà cung cấp bao bì BrewLite',                  '02838777777', 'Nguyễn Thanh Bình', 'baobi@brewlite.example.com',     '1900000000077', 'ACB',         'Khu công nghiệp Tân Bình, TP.HCM'),
('NCC-LEPETIT',     'Tiệm Bánh Le Petit',                           '02838666666', 'Võ Minh Tuấn',     'order@lepetit.example.com',     '1900000000066', 'Sacombank',   '15 Trần Hưng Đạo, Quận 5, TP.HCM');

INSERT INTO supplier_item (supplier_id, item_type, ingredient_id, product_id, unit_cost)
SELECT s.supplier_id, v.itype, i.ingredient_id, p.product_id, v.cost
FROM (VALUES
    ('NCC-CAPHE',       'INGREDIENT', 'ING-ROBUSTA',    NULL,             250),
    ('NCC-CAPHE',       'INGREDIENT', 'ING-TRA-DEN',    NULL,             180),
    ('NCC-VINAMILK-DL', 'INGREDIENT', 'ING-SUA-DAC',    NULL,             60),
    ('NCC-VINAMILK-DL', 'INGREDIENT', 'ING-SUA-TUOI',   NULL,             30),
    ('NCC-VINAMILK-DL', 'INGREDIENT', 'ING-KEM-BEO',    NULL,             80),
    ('NCC-ACHAU',       'INGREDIENT', 'ING-BOT-MATCHA', NULL,             900),
    ('NCC-ACHAU',       'INGREDIENT', 'ING-BOT-CHOCO',  NULL,             300),
    ('NCC-ACHAU',       'INGREDIENT', 'ING-TRAN-CHAU',  NULL,             70),
    ('NCC-ACHAU',       'INGREDIENT', 'ING-DUONG',      NULL,             22),
    ('NCC-ACHAU',       'PRODUCT',    NULL,             'NUOC-SUOI',      7000),
    ('NCC-MONIN',       'INGREDIENT', 'ING-SIRO-DAO',   NULL,             120),
    ('NCC-MONIN',       'INGREDIENT', 'ING-SIRO-VAI',   NULL,             130),
    ('NCC-MONIN',       'INGREDIENT', 'ING-SIRO-HONG',  NULL,             180),
    ('NCC-TRAICAY',     'INGREDIENT', 'ING-TRAI-DAO',   NULL,             100),
    ('NCC-TRAICAY',     'INGREDIENT', 'ING-VAI',        NULL,             150),
    ('NCC-TRAICAY',     'INGREDIENT', 'ING-CAM',        NULL,             40),
    ('NCC-TRAICAY',     'INGREDIENT', 'ING-SA',         NULL,             25),
    ('NCC-BAOBI',       'INGREDIENT', 'ING-LY-NHUA-M',  NULL,             600),
    ('NCC-BAOBI',       'INGREDIENT', 'ING-LY-NHUA-L',  NULL,             800),
    ('NCC-BAOBI',       'INGREDIENT', 'ING-NAP-LY',     NULL,             300),
    ('NCC-BAOBI',       'INGREDIENT', 'ING-ONG-HUT',    NULL,             150),
    ('NCC-BAOBI',       'INGREDIENT', 'ING-KHAN-GIAY',  NULL,             100),
    ('NCC-BAOBI',       'INGREDIENT', 'ING-TUI-MANG-VE',NULL,             500),
    ('NCC-BAOBI',       'INGREDIENT', 'ING-MANG-EP',    NULL,             200),
    ('NCC-LEPETIT',     'PRODUCT',    NULL,             'BANH-CROISSANT', 18000),
    ('NCC-LEPETIT',     'PRODUCT',    NULL,             'BANH-TIRAMISU',  28000)
) AS v(sc, itype, ic, pc, cost)
JOIN supplier s        ON s.supplier_code   = v.sc
LEFT JOIN ingredient i ON i.ingredient_code = v.ic
LEFT JOIN product p    ON p.product_code    = v.pc;

INSERT INTO branch_inventory_threshold (branch_id, item_type, ingredient_id, min_threshold, max_threshold)
SELECT b.branch_id, 'INGREDIENT', i.ingredient_id,
       v.min_qty * CASE WHEN b.branch_code = 'CN-Q5' THEN 0.2 ELSE 1 END,
       v.max_qty * CASE WHEN b.branch_code = 'CN-Q5' THEN 0.2 ELSE 1 END
FROM (VALUES
    ('ING-ROBUSTA',    5000, 25000), ('ING-SUA-DAC',   3000, 15000), ('ING-SUA-TUOI',   6000, 30000),
    ('ING-KEM-BEO',    2000, 8000),  ('ING-TRA-DEN',   1000, 5000),  ('ING-BOT-MATCHA',  300, 1500),
    ('ING-BOT-CHOCO',   800, 4000),  ('ING-TRAN-CHAU', 2000, 10000), ('ING-DUONG',      5000, 30000),
    ('ING-SIRO-DAO',   1000, 6000),  ('ING-TRAI-DAO',  2000, 8000),  ('ING-CAM',        2000, 10000),
    ('ING-SA',          500, 3000),  ('ING-SIRO-VAI',  1000, 6000),  ('ING-VAI',        2000, 8000),
    ('ING-SIRO-HONG',   500, 3000),  ('ING-LY-NHUA-M', 2000, 10000), ('ING-LY-NHUA-L',  2000, 10000),
    ('ING-NAP-LY',     4000, 20000), ('ING-ONG-HUT',   4000, 20000), ('ING-KHAN-GIAY',  2000, 10000),
    ('ING-TUI-MANG-VE',1000,  5000), ('ING-MANG-EP',   2000, 10000)
) AS v(ic, min_qty, max_qty)
CROSS JOIN branch b
JOIN ingredient i ON i.ingredient_code = v.ic;

INSERT INTO branch_inventory_threshold (branch_id, item_type, product_id, min_threshold, max_threshold)
SELECT b.branch_id, 'PRODUCT', p.product_id,
       v.min_qty * CASE WHEN b.branch_code = 'CN-Q5' THEN 0.2 ELSE 1 END,
       v.max_qty * CASE WHEN b.branch_code = 'CN-Q5' THEN 0.2 ELSE 1 END
FROM (VALUES
    ('NUOC-SUOI', 24, 120), ('BANH-CROISSANT', 10, 60), ('BANH-TIRAMISU', 8, 40)
) AS v(pc, min_qty, max_qty)
CROSS JOIN branch b
JOIN product p ON p.product_code = v.pc;

INSERT INTO branch_product_price (branch_id, product_id, custom_price)
SELECT b.branch_id, p.product_id, v.price
FROM (VALUES
    ('CF-MILK', 32000), ('TEA-PEACH', 38000), ('CF-DEN', 28000), ('BANH-CROISSANT', 32000)
) AS v(pc, price)
JOIN product p ON p.product_code = v.pc
JOIN branch b  ON b.branch_code  = 'CN-Q5';

-- 12.6. Customers & Promotions
INSERT INTO membership_tier (tier_code, tier_name, discount_percentage, min_spending_required) VALUES
('BRONZE',   'Thành Viên Mới',      0,  0),
('SILVER',   'Thành Viên Bạc',      5,  500000.00),
('GOLD',     'Khách Hàng Thân Thiết', 10, 1000000.00),
('PLATINUM', 'Thành Viên Bạch Kim', 15, 5000000.00);

INSERT INTO customer (customer_code, phone_number, full_name, gender, total_spent, tier_id)
SELECT 'KH-' || v.phone, v.phone, v.name, v.gender, v.spent, t.tier_id
FROM (VALUES
    ('0909999999', 'Khách Hàng Mẫu',   'male',   1500000, 'GOLD'),
    ('0912000001', 'Nguyễn Thị Lan',   'female', 120000,  'BRONZE'),
    ('0912000002', 'Trần Văn Hùng',    'male',   650000,  'SILVER'),
    ('0912000003', 'Lê Minh Châu',     'female', 1250000, 'GOLD'),
    ('0912000004', 'Phạm Gia Bảo',     'male',   5600000, 'PLATINUM'),
    ('0912000005', 'Hoàng Thu Thủy',   'female', 800000,  'SILVER'),
    ('0912000006', 'Vũ Đức Anh',       'male',   0,       'BRONZE'),
    ('0912000007', 'Đỗ Ngọc Diệp',     'female', 2300000, 'GOLD'),
    ('0912000008', 'Bùi Quang Huy',    'male',   300000,  'BRONZE')
) AS v(phone, name, gender, spent, tier_code)
JOIN membership_tier t ON t.tier_code = v.tier_code;

INSERT INTO promotion (
    promotion_code, promotion_name, promotion_type, voucher_code, 
    category_id, product_id, branch_id, discount_percentage, start_date, end_date
)
SELECT 
    v.code, v.name, v.ptype, v.voucher, 
    c.category_id, p.product_id, b.branch_id, v.pct, v.sd::date, v.ed::date
FROM (VALUES
    ('PRM-HAPPY-TRA', 'Happy Hour giảm 10% nhóm Trà Trái Cây',    'AUTO',    NULL,            'CAT-TRA', NULL,             NULL,       10, '2026-11-01', '2026-12-31'),
    ('PRM-WELCOME',   'Voucher chào mừng khách mới giảm 20%',      'VOUCHER', 'WELCOME20',     NULL,      NULL,             NULL,       20, '2026-11-01', '2026-12-31'),
    ('PRM-BF2026',    'Black Friday 2026 giảm 15%',                'VOUCHER', 'BLACKFRIDAY15', NULL,      NULL,             NULL,       15, '2026-11-27', '2026-11-30'),
    ('PRM-Q5-CF',     'Ưu đãi cà phê Quận 5 giảm 5%',              'AUTO',    NULL,            'CAT-CF',  NULL,             'CN-Q5',    5,  '2026-12-01', '2026-12-31'),
    ('PRM-OCT-TSTT',  'Trà sữa truyền thống giảm 8% (đã kết thúc)','AUTO',    NULL,            NULL,      'TS-TRUYENTHONG', NULL,       8,  '2026-10-01', '2026-10-31'),
    ('PRM-TET2027',   'Voucher Tết 2027 giảm 10%',                 'VOUCHER', 'TET2027',       NULL,      NULL,             NULL,       10, '2027-01-15', '2027-02-15')
) AS v(code, name, ptype, voucher, cat_code, prod_code, branch_code, pct, sd, ed)
LEFT JOIN category c ON c.category_code = v.cat_code
LEFT JOIN product  p ON p.product_code  = v.prod_code
LEFT JOIN branch   b ON b.branch_code   = v.branch_code;

-- 12.7. Shift Schedules, Work Shifts & Attendance Logs
INSERT INTO shift_schedule (schedule_code, branch_id, employee_id, work_date, shift_name, assigned_role, start_time, end_time, schedule_status, note)
SELECT v.code, b.branch_id, e.employee_id, v.wd::date, v.shift_name, v.arole, v.st::time, v.et::time, v.status, v.note
FROM (VALUES
    ('SCH-DA-261123-C1', 'CN-DITAN', 'NV-CASHIER-02',    '2026-11-23', 'Ca Chiều', 'Thu ngân chính', '15:00', '22:00', 'absent',    'Nghỉ phép có xin trước'),
    ('SCH-DA-261124-S1', 'CN-DITAN', 'NV-CASHIER-01',    '2026-11-24', 'Ca Sáng',  'Thu ngân chính', '07:00', '15:00', 'completed', NULL),
    ('SCH-DA-261124-S2', 'CN-DITAN', 'NV-BARISTA-01',    '2026-11-24', 'Ca Sáng',  'Pha chế',        '07:00', '15:00', 'completed', NULL),
    ('SCH-DA-261124-C1', 'CN-DITAN', 'NV-CASHIER-02',    '2026-11-24', 'Ca Chiều', 'Thu ngân chính', '15:00', '22:00', 'completed', NULL),
    ('SCH-Q5-261124-S1', 'CN-Q5',    'NV-CASHIER-Q5-01', '2026-11-24', 'Ca Sáng',  'Thu ngân chính', '07:00', '15:00', 'completed', NULL),
    ('SCH-Q5-261124-S2', 'CN-Q5',    'NV-BARISTA-Q5-01', '2026-11-24', 'Ca Sáng',  'Pha chế',        '07:00', '15:00', 'completed', NULL),
    ('SCH-DA-261125-S1', 'CN-DITAN', 'NV-CASHIER-01',    '2026-11-25', 'Ca Sáng',  'Thu ngân chính', '07:00', '15:00', 'assigned',  NULL),
    ('SCH-DA-261125-S2', 'CN-DITAN', 'NV-BARISTA-01',    '2026-11-25', 'Ca Sáng',  'Pha chế',        '07:00', '15:00', 'assigned',  NULL),
    ('SCH-DA-261125-C1', 'CN-DITAN', 'NV-CASHIER-02',    '2026-11-25', 'Ca Chiều', 'Thu ngân chính', '15:00', '22:00', 'assigned',  NULL),
    ('SCH-Q5-261125-S1', 'CN-Q5',    'NV-CASHIER-Q5-01', '2026-11-25', 'Ca Sáng',  'Thu ngân chính', '07:00', '15:00', 'assigned',  NULL),
    ('SCH-Q5-261125-S2', 'CN-Q5',    'NV-BARISTA-Q5-01', '2026-11-25', 'Ca Sáng',  'Pha chế',        '07:00', '15:00', 'assigned',  NULL),
    ('SCH-DA-261126-S1', 'CN-DITAN', 'NV-CASHIER-02',    '2026-11-26', 'Ca Sáng',  'Thu ngân chính', '07:00', '15:00', 'assigned',  'Ca dự kiến')
) AS v(code, branch_code, emp_code, wd, shift_name, arole, st, et, status, note)
JOIN branch   b ON b.branch_code   = v.branch_code
JOIN employee e ON e.employee_code = v.emp_code;

INSERT INTO work_shift (shift_code, branch_id, employee_id, schedule_id, open_time, close_time, employee_name_snapshot, initial_balance, shift_status, note)
SELECT v.code, b.branch_id, e.employee_id, sc.schedule_id,
       v.ot::timestamptz, v.ct::timestamptz, e.full_name, v.init_bal, v.status, v.note
FROM (VALUES
    ('WS-DA-261124-S', 'CN-DITAN', 'NV-CASHIER-01',    'SCH-DA-261124-S1', '2026-11-24 06:55:00+07', '2026-11-24 15:05:00+07', 500000, 'closed', 'Ca sáng bình thường'),
    ('WS-Q5-261124-S', 'CN-Q5',    'NV-CASHIER-Q5-01', 'SCH-Q5-261124-S1', '2026-11-24 06:58:00+07', '2026-11-24 15:02:00+07', 500000, 'closed', 'Lệch két 5.000đ'),
    ('WS-DA-261125-S', 'CN-DITAN', 'NV-CASHIER-01',    'SCH-DA-261125-S1', '2026-11-25 06:57:00+07', NULL,                      500000, 'open',   NULL),
    ('WS-Q5-261125-S', 'CN-Q5',    'NV-CASHIER-Q5-01', 'SCH-Q5-261125-S1', '2026-11-25 07:02:00+07', NULL,                      500000, 'open',   NULL)
) AS v(code, branch_code, emp_code, sched_code, ot, ct, init_bal, status, note)
JOIN branch       b  ON b.branch_code     = v.branch_code
JOIN employee     e  ON e.employee_code   = v.emp_code
JOIN shift_schedule sc ON sc.schedule_code = v.sched_code;

INSERT INTO shift_attendance_log (branch_id, shift_id, employee_id, action_type, created_at)
SELECT ws.branch_id, ws.shift_id, e.employee_id, v.action, v.ts::timestamptz
FROM (VALUES
    ('WS-DA-261124-S', 'NV-CASHIER-01',    'openShift',  '2026-11-24 06:55:00+07'),
    ('WS-DA-261124-S', 'NV-CASHIER-01',    'closeShift', '2026-11-24 15:05:00+07'),
    ('WS-Q5-261124-S', 'NV-CASHIER-Q5-01', 'openShift',  '2026-11-24 06:58:00+07'),
    ('WS-Q5-261124-S', 'NV-CASHIER-Q5-01', 'closeShift', '2026-11-24 15:02:00+07'),
    ('WS-DA-261125-S', 'NV-CASHIER-01',    'openShift',  '2026-11-25 06:57:00+07'),
    ('WS-Q5-261125-S', 'NV-CASHIER-Q5-01', 'openShift',  '2026-11-25 07:02:00+07')
) AS v(sc, emp_code, action, ts)
JOIN work_shift ws ON ws.shift_code    = v.sc
JOIN employee   e  ON e.employee_code  = v.emp_code;

-- 12.8. Inventory Import Tickets & Batches
INSERT INTO inventory_import_ticket (ticket_code, branch_id, import_time, employee_id, confirmed_by_id, supplier_id,
    supplier_name_snapshot, employee_name_snapshot, payment_status, note)
SELECT v.code, b.branch_id, v.it::timestamptz, e.employee_id, cf.employee_id, s.supplier_id,
       COALESCE(s.supplier_name, 'Kho Trung Tâm BrewLite Dĩ An (nhập chuyển kho)'),
       e.full_name, v.pay, v.note
FROM (VALUES
    ('IT-DA-261120-001', 'CN-DITAN', '2026-11-20 09:00:00+07', 'NV-MANAGER-DIAN', 'NV-ADMIN',       'NCC-CAPHE',       'PAID',          'Nhập cà phê, trà đen'),
    ('IT-DA-261120-002', 'CN-DITAN', '2026-11-20 10:30:00+07', 'NV-MANAGER-DIAN', 'NV-ADMIN',       'NCC-VINAMILK-DL', 'PAID',          'Nhập sữa các loại'),
    ('IT-DA-261121-001', 'CN-DITAN', '2026-11-21 09:30:00+07', 'NV-MANAGER-DIAN', 'NV-ADMIN',       'NCC-ACHAU',       'partiallyPaid', 'Nhập bột, trân châu, đường, nước suối'),
    ('IT-DA-261121-002', 'CN-DITAN', '2026-11-21 14:00:00+07', 'NV-MANAGER-DIAN', 'NV-ADMIN',       'NCC-MONIN',       'UNPAID',        'Nhập siro đào'),
    ('IT-DA-261122-001', 'CN-DITAN', '2026-11-22 07:30:00+07', 'NV-MANAGER-DIAN', 'NV-ADMIN',       'NCC-TRAICAY',     'PAID',          'Mua trái cây tại chợ'),
    ('IT-DA-261122-002', 'CN-DITAN', '2026-11-22 08:00:00+07', 'NV-MANAGER-DIAN', 'NV-ADMIN',       'NCC-LEPETIT',     'PAID',          'Nhập bánh ngọt'),
    ('IT-Q5-261123-001', 'CN-Q5',    '2026-11-23 11:30:00+07', 'NV-MANAGER-Q5',   'NV-MANAGER-Q5',  NULL,              'PAID',          'Nhận hàng chuyển kho từ Dĩ An (TF-DA-Q5-261123-001)')
) AS v(code, branch_code, it, emp_code, conf_code, sup_code, pay, note)
JOIN branch   b  ON b.branch_code    = v.branch_code
JOIN employee e  ON e.employee_code  = v.emp_code
JOIN employee cf ON cf.employee_code = v.conf_code
LEFT JOIN supplier s ON s.supplier_code = v.sup_code;

INSERT INTO inventory_import_ticket (
    ticket_code, branch_id, import_time, employee_id, confirmed_by_id,
    supplier_name_snapshot, employee_name_snapshot, total_amount, is_opening_stock,
    payment_status, processing_status, note
)
SELECT v.ticket_code, b.branch_id, CURRENT_TIMESTAMP, e.employee_id, e.employee_id,
       'Nhà cung cấp seed menu', e.full_name, 0, TRUE, 'PAID', 'completed',
       'Bổ sung tồn đầu kỳ nguyên liệu, bán thành phẩm và sản phẩm để phục vụ menu.'
FROM (VALUES
    ('IT-MENU-DA-001', 'CN-DITAN', 'NV-MANAGER-DIAN'),
    ('IT-MENU-Q5-001', 'CN-Q5',    'NV-MANAGER-Q5')
) AS v(ticket_code, branch_code, employee_code)
JOIN branch b ON b.branch_code = v.branch_code
JOIN employee e ON e.employee_code = v.employee_code;

INSERT INTO inventory_batch (batch_code, branch_id, ticket_id, item_type, product_id, ingredient_id,
    item_name_snapshot, item_unit_snapshot, quantity, remaining_quantity, import_date, manufactured_date,
    expiry_date, unit_cost)
SELECT v.code, b.branch_id, t.ticket_id, v.itype, p.product_id, i.ingredient_id,
       COALESCE(i.ingredient_name, p.product_name), COALESCE(i.unit, p.unit),
       v.qty, v.rem, v.imp::date, v.mfg::date, v.exp::date, v.cost
FROM (VALUES
    ('B-DA-ROBUSTA-1120',   'CN-DITAN', 'IT-DA-261120-001', 'INGREDIENT', NULL,             'ING-ROBUSTA',    20000, 15500, '2026-11-20', NULL,         '2027-05-20', 250),
    ('B-DA-TRADEN-1120',    'CN-DITAN', 'IT-DA-261120-001', 'INGREDIENT', NULL,             'ING-TRA-DEN',    5000,  3600,  '2026-11-20', NULL,         '2027-08-20', 180),
    ('B-DA-SUADAC-1120',    'CN-DITAN', 'IT-DA-261120-002', 'INGREDIENT', NULL,             'ING-SUA-DAC',    15000, 11800, '2026-11-20', NULL,         '2027-03-01', 60),
    ('B-DA-SUATUOI-1120',   'CN-DITAN', 'IT-DA-261120-002', 'INGREDIENT', NULL,             'ING-SUA-TUOI',   30000, 21000, '2026-11-20', NULL,         '2026-12-20', 30),
    ('B-DA-KEMBEO-1120',    'CN-DITAN', 'IT-DA-261120-002', 'INGREDIENT', NULL,             'ING-KEM-BEO',    8000,  6200,  '2026-11-20', NULL,         '2027-06-01', 80),
    ('B-DA-MATCHA-1121',    'CN-DITAN', 'IT-DA-261121-001', 'INGREDIENT', NULL,             'ING-BOT-MATCHA', 1500,  1100,  '2026-11-21', NULL,         '2027-02-15', 900),
    ('B-DA-CHOCO-1121',     'CN-DITAN', 'IT-DA-261121-001', 'INGREDIENT', NULL,             'ING-BOT-CHOCO',  4000,  3300,  '2026-11-21', NULL,         '2027-04-10', 300),
    ('B-DA-TRANCHAU-1121',  'CN-DITAN', 'IT-DA-261121-001', 'INGREDIENT', NULL,             'ING-TRAN-CHAU',  10000, 8200,  '2026-11-21', NULL,         '2027-04-01', 70),
    ('B-DA-DUONG-1121',     'CN-DITAN', 'IT-DA-261121-001', 'INGREDIENT', NULL,             'ING-DUONG',      30000, 22000, '2026-11-21', NULL,         '2028-01-01', 22),
    ('B-DA-NUOCSUOI-1121',  'CN-DITAN', 'IT-DA-261121-001', 'PRODUCT',    'NUOC-SUOI',      NULL,             120,   96,    '2026-11-21', '2026-10-01', '2027-08-01', 7000),
    ('B-DA-SIRODAO-1121',   'CN-DITAN', 'IT-DA-261121-002', 'INGREDIENT', NULL,             'ING-SIRO-DAO',   6000,  4800,  '2026-11-21', NULL,         '2027-06-30', 120),
    ('B-DA-TRAIDAO-1122',   'CN-DITAN', 'IT-DA-261122-001', 'INGREDIENT', NULL,             'ING-TRAI-DAO',   8000,  6500,  '2026-11-22', NULL,         '2026-12-05', 100),
    ('B-DA-CAM-1122',       'CN-DITAN', 'IT-DA-261122-001', 'INGREDIENT', NULL,             'ING-CAM',        10000, 7800,  '2026-11-22', NULL,         '2026-12-02', 40),
    ('B-DA-SA-1122',        'CN-DITAN', 'IT-DA-261122-001', 'INGREDIENT', NULL,             'ING-SA',         3000,  2400,  '2026-11-22', NULL,         '2026-12-02', 25),
    ('B-DA-CROISSANT-1122', 'CN-DITAN', 'IT-DA-261122-002', 'PRODUCT',    'BANH-CROISSANT', NULL,             60,    38,    '2026-11-22', '2026-11-22', '2026-11-28', 18000),
    ('B-DA-TIRAMISU-1122',  'CN-DITAN', 'IT-DA-261122-002', 'PRODUCT',    'BANH-TIRAMISU',  NULL,             40,    31,    '2026-11-22', '2026-11-22', '2026-11-29', 28000),
    ('B-Q5-ROBUSTA-1123',   'CN-Q5',    'IT-Q5-261123-001', 'INGREDIENT', NULL,             'ING-ROBUSTA',    3000,  2600,  '2026-11-23', NULL,         '2027-05-20', 250),
    ('B-Q5-SUADAC-1123',    'CN-Q5',    'IT-Q5-261123-001', 'INGREDIENT', NULL,             'ING-SUA-DAC',    2000,  1700,  '2026-11-23', NULL,         '2027-03-01', 60),
    ('B-Q5-SUATUOI-1123',   'CN-Q5',    'IT-Q5-261123-001', 'INGREDIENT', NULL,             'ING-SUA-TUOI',   6000,  5000,  '2026-11-23', NULL,         '2026-12-20', 30),
    ('B-Q5-KEMBEO-1123',    'CN-Q5',    'IT-Q5-261123-001', 'INGREDIENT', NULL,             'ING-KEM-BEO',    1500,  1300,  '2026-11-23', NULL,         '2027-06-01', 80),
    ('B-Q5-TRADEN-1123',    'CN-Q5',    'IT-Q5-261123-001', 'INGREDIENT', NULL,             'ING-TRA-DEN',    1000,  900,   '2026-11-23', NULL,         '2027-08-20', 180),
    ('B-Q5-DUONG-1123',     'CN-Q5',    'IT-Q5-261123-001', 'INGREDIENT', NULL,             'ING-DUONG',      4000,  3700,  '2026-11-23', NULL,         '2028-01-01', 22),
    ('B-Q5-MATCHA-1123',    'CN-Q5',    'IT-Q5-261123-001', 'INGREDIENT', NULL,             'ING-BOT-MATCHA', 300,   260,   '2026-11-23', NULL,         '2027-02-15', 900),
    ('B-Q5-SIRODAO-1123',   'CN-Q5',    'IT-Q5-261123-001', 'INGREDIENT', NULL,             'ING-SIRO-DAO',   1000,  880,   '2026-11-23', NULL,         '2027-06-30', 120),
    ('B-Q5-TRANCHAU-1123',  'CN-Q5',    'IT-Q5-261123-001', 'INGREDIENT', NULL,             'ING-TRAN-CHAU',  1500,  1300,  '2026-11-23', NULL,         '2027-04-01', 70),
    ('B-Q5-TRAIDAO-1123',   'CN-Q5',    'IT-Q5-261123-001', 'INGREDIENT', NULL,             'ING-TRAI-DAO',   1500,  1200,  '2026-11-23', NULL,         '2026-12-05', 100),
    ('B-Q5-CAM-1123',       'CN-Q5',    'IT-Q5-261123-001', 'INGREDIENT', NULL,             'ING-CAM',        2000,  1500,  '2026-11-23', NULL,         '2026-12-02', 40),
    ('B-Q5-SA-1123',        'CN-Q5',    'IT-Q5-261123-001', 'INGREDIENT', NULL,             'ING-SA',         500,   400,   '2026-11-23', NULL,         '2026-12-02', 25),
    ('B-Q5-NUOCSUOI-1123',  'CN-Q5',    'IT-Q5-261123-001', 'PRODUCT',    'NUOC-SUOI',      NULL,             24,    20,    '2026-11-23', '2026-10-01', '2027-08-01', 7000),
    ('B-Q5-CROISSANT-1123', 'CN-Q5',    'IT-Q5-261123-001', 'PRODUCT',    'BANH-CROISSANT', NULL,             12,    6,     '2026-11-23', '2026-11-22', '2026-11-28', 18000)
) AS v(code, branch_code, ticket_code, itype, prod_code, ing_code, qty, rem, imp, mfg, exp, cost)
JOIN branch b                  ON b.branch_code     = v.branch_code
JOIN inventory_import_ticket t ON t.ticket_code     = v.ticket_code
LEFT JOIN ingredient i         ON i.ingredient_code = v.ing_code
LEFT JOIN product p            ON p.product_code    = v.prod_code;

UPDATE inventory_import_ticket t
SET total_amount = s.sub
FROM (SELECT ticket_id, SUM(quantity * unit_cost) AS sub FROM inventory_batch GROUP BY ticket_id) s
WHERE s.ticket_id = t.ticket_id;

INSERT INTO inventory_batch (
    batch_code, branch_id, ticket_id, item_type, product_id, ingredient_id,
    item_name_snapshot, item_unit_snapshot, quantity, remaining_quantity,
    import_date, manufactured_date, expiry_date, unit_cost
)
SELECT 'B-MENU-' || v.branch_key || '-' || i.ingredient_code,
       b.branch_id, t.ticket_id, 'INGREDIENT', NULL, i.ingredient_id,
       i.ingredient_name, i.unit, q.counter_quantity + q.reserve_quantity, q.reserve_quantity,
       CURRENT_DATE, NULL, CURRENT_DATE + q.shelf_life_days, i.default_unit_cost
FROM (VALUES
    ('DA', 'CN-DITAN', 'IT-MENU-DA-001'),
    ('Q5', 'CN-Q5',    'IT-MENU-Q5-001')
) AS v(branch_key, branch_code, ticket_code)
CROSS JOIN (VALUES
    ('ING-ROBUSTA',     5000, 5000, 180),
    ('ING-SUA-DAC',     5000, 5000, 180),
    ('ING-SIRO-DAO',    3000, 3000, 180),
    ('ING-DUONG',      10000,10000, 365),
    ('ING-TRA-DEN',     5000, 5000, 180),
    ('ING-SUA-TUOI',   10000,10000,  60),
    ('ING-BOT-MATCHA',  1500, 1500, 180),
    ('ING-BOT-CHOCO',   3000, 3000, 180),
    ('ING-KEM-BEO',     5000, 5000, 180),
    ('ING-TRAI-DAO',    5000, 5000,  30),
    ('ING-CAM',         5000, 5000,  14),
    ('ING-SA',          2500, 2500,  14),
    ('ING-TRAN-CHAU',   5000, 5000, 180),
    ('ING-SIRO-VAI',    3000, 3000, 180),
    ('ING-VAI',         5000, 5000,  30),
    ('ING-SIRO-HONG',   2500, 2500, 180),
    ('ING-LY-NHUA-M',  10000,10000, 365),
    ('ING-LY-NHUA-L',  10000,10000, 365),
    ('ING-NAP-LY',     20000,20000, 365),
    ('ING-ONG-HUT',    20000,20000, 365),
    ('ING-KHAN-GIAY',  10000,10000, 365),
    ('ING-TUI-MANG-VE', 5000, 5000, 365),
    ('ING-MANG-EP',    10000,10000, 365)
) AS q(ingredient_code, counter_quantity, reserve_quantity, shelf_life_days)
JOIN branch b ON b.branch_code = v.branch_code
JOIN inventory_import_ticket t ON t.ticket_code = v.ticket_code
JOIN ingredient i ON i.ingredient_code = q.ingredient_code;

INSERT INTO inventory_batch (
    batch_code, branch_id, ticket_id, item_type, product_id, ingredient_id,
    item_name_snapshot, item_unit_snapshot, quantity, remaining_quantity,
    import_date, manufactured_date, expiry_date, unit_cost
)
SELECT 'B-MENU-' || v.branch_key || '-' || p.product_code,
       b.branch_id, t.ticket_id, 'PRODUCT', p.product_id, NULL,
       p.product_name, p.unit, q.counter_quantity + q.reserve_quantity, q.reserve_quantity,
       CURRENT_DATE, CURRENT_DATE, CURRENT_DATE + q.shelf_life_days, q.unit_cost
FROM (VALUES
    ('DA', 'CN-DITAN', 'IT-MENU-DA-001'),
    ('Q5', 'CN-Q5',    'IT-MENU-Q5-001')
) AS v(branch_key, branch_code, ticket_code)
CROSS JOIN (VALUES
    ('NUOC-SUOI',      200, 200, 365,  7000),
    ('BANH-CROISSANT', 100, 100,  14, 18000),
    ('BANH-TIRAMISU',  100, 100,  14, 28000)
) AS q(product_code, counter_quantity, reserve_quantity, shelf_life_days, unit_cost)
JOIN branch b ON b.branch_code = v.branch_code
JOIN inventory_import_ticket t ON t.ticket_code = v.ticket_code
JOIN product p ON p.product_code = q.product_code;

UPDATE inventory_import_ticket t
SET total_amount = s.total_amount
FROM (
    SELECT ticket_id, SUM(quantity * unit_cost) AS total_amount
    FROM inventory_batch
    WHERE batch_code LIKE 'B-MENU-%'
    GROUP BY ticket_id
) s
WHERE s.ticket_id = t.ticket_id;

-- 12.9. Transfers, Counter Inventory & Semi Batches
INSERT INTO inventory_transfer_ticket (transfer_code, from_branch_id, to_branch_id, created_by_id, received_by_id,
    from_branch_name_snapshot, to_branch_name_snapshot, transfer_status, dispatched_at, received_at, note)
SELECT v.code, fb.branch_id, tb.branch_id, cb.employee_id, rb.employee_id,
       fb.branch_name, tb.branch_name, v.status, v.disp::timestamptz, v.recv::timestamptz, v.note
FROM (VALUES
    ('TF-DA-Q5-261123-001', 'CN-DITAN', 'CN-Q5', 'NV-MANAGER-DIAN', 'NV-MANAGER-Q5', 'completed', '2026-11-23 09:00:00+07', '2026-11-23 11:30:00+07', 'Chuyển hàng định kỳ từ kho trung tâm'),
    ('TF-DA-Q5-261125-001', 'CN-DITAN', 'CN-Q5', 'NV-MANAGER-DIAN', NULL,            'inTransit', '2026-11-25 08:30:00+07', NULL,                      'Bổ sung sữa tươi và kem béo')
) AS v(code, from_code, to_code, cb_code, rb_code, status, disp, recv, note)
JOIN branch fb   ON fb.branch_code = v.from_code
JOIN branch tb   ON tb.branch_code = v.to_code
JOIN employee cb ON cb.employee_code = v.cb_code
LEFT JOIN employee rb ON rb.employee_code = v.rb_code;

INSERT INTO inventory_transfer_detail (transfer_id, batch_id, quantity)
SELECT t.transfer_id, b.batch_id, v.qty
FROM (VALUES
    ('TF-DA-Q5-261123-001', 'B-DA-ROBUSTA-1120',   3000),
    ('TF-DA-Q5-261123-001', 'B-DA-SUADAC-1120',    2000),
    ('TF-DA-Q5-261123-001', 'B-DA-SUATUOI-1120',   6000),
    ('TF-DA-Q5-261123-001', 'B-DA-KEMBEO-1120',    1500),
    ('TF-DA-Q5-261123-001', 'B-DA-TRADEN-1120',    1000),
    ('TF-DA-Q5-261123-001', 'B-DA-DUONG-1121',     4000),
    ('TF-DA-Q5-261123-001', 'B-DA-MATCHA-1121',    300),
    ('TF-DA-Q5-261123-001', 'B-DA-SIRODAO-1121',   1000),
    ('TF-DA-Q5-261123-001', 'B-DA-TRANCHAU-1121',  1500),
    ('TF-DA-Q5-261123-001', 'B-DA-TRAIDAO-1122',   1500),
    ('TF-DA-Q5-261123-001', 'B-DA-CAM-1122',       2000),
    ('TF-DA-Q5-261123-001', 'B-DA-SA-1122',        500),
    ('TF-DA-Q5-261123-001', 'B-DA-NUOCSUOI-1121',  24),
    ('TF-DA-Q5-261123-001', 'B-DA-CROISSANT-1122', 12),
    ('TF-DA-Q5-261125-001', 'B-DA-SUATUOI-1120',   4000),
    ('TF-DA-Q5-261125-001', 'B-DA-KEMBEO-1120',    1000)
) AS v(tc, bc, qty)
JOIN inventory_transfer_ticket t ON t.transfer_code = v.tc
JOIN inventory_batch b           ON b.batch_code    = v.bc;

INSERT INTO counter_inventory (branch_id, source_batch_id, item_type, product_id, ingredient_id, batch_code, expiry_date, exported_quantity, remaining_quantity, status)
SELECT br.branch_id, b.batch_id, b.item_type, b.product_id, b.ingredient_id, b.batch_code, b.expiry_date, v.exported, v.remaining, v.status
FROM (VALUES
    ('CN-DITAN', 'B-DA-SUATUOI-1120',   3000, 1800, 'ACTIVE'),
    ('CN-DITAN', 'B-DA-KEMBEO-1120',    800,  500,  'ACTIVE'),
    ('CN-DITAN', 'B-DA-CROISSANT-1122', 20,   12,   'ACTIVE'),
    ('CN-DITAN', 'B-DA-TIRAMISU-1122',  12,   8,    'ACTIVE'),
    ('CN-DITAN', 'B-DA-NUOCSUOI-1121',  48,   36,   'ACTIVE'),
    ('CN-Q5',    'B-Q5-SUATUOI-1123',   2000, 1400, 'ACTIVE'),
    ('CN-Q5',    'B-Q5-CROISSANT-1123', 12,   6,    'ACTIVE'),
    ('CN-Q5',    'B-Q5-NUOCSUOI-1123',  24,   20,   'ACTIVE'),
    ('CN-Q5',    'B-Q5-KEMBEO-1123',    500,  0,    'DEPLETED')
) AS v(branch_code, bc, exported, remaining, status)
JOIN branch br          ON br.branch_code = v.branch_code
JOIN inventory_batch b  ON b.batch_code   = v.bc;

INSERT INTO counter_inventory (
    branch_id, source_batch_id, item_type, product_id, ingredient_id,
    batch_code, expiry_date, exported_quantity, remaining_quantity, status
)
SELECT b.branch_id, b.batch_id, b.item_type, b.product_id, b.ingredient_id,
       b.batch_code, b.expiry_date, b.quantity - b.remaining_quantity,
       b.quantity - b.remaining_quantity, 'ACTIVE'
FROM inventory_batch b
WHERE b.batch_code LIKE 'B-MENU-%';

INSERT INTO semi_product_batch (batch_code, branch_id, shift_id, semi_product_id, cooked_by_id, batch_count,
    actual_produced_quantity, remaining_quantity, cooked_at, expires_at, total_cost, status, note)
SELECT v.code, b.branch_id, ws.shift_id, sp.semi_product_id, e.employee_id, v.cnt, v.actual, v.rem,
       v.cooked::timestamptz, v.expires::timestamptz, v.cost, v.status, v.note
FROM (VALUES
    ('SPB-DA-261125-001', 'CN-DITAN', 'WS-DA-261125-S', 'BTP-COT-CF',     'NV-BARISTA-01',    2.00, 1950, 1500, '2026-11-25 06:30:00+07', '2026-11-26 06:30:00+07', 350000, 'ACTIVE',  NULL),
    ('SPB-DA-261125-002', 'CN-DITAN', 'WS-DA-261125-S', 'BTP-TRA-DEN',    'NV-BARISTA-01',    1.00, 1950, 1200, '2026-11-25 06:40:00+07', '2026-11-25 18:40:00+07', 10800,  'ACTIVE',  NULL),
    ('SPB-DA-261125-003', 'CN-DITAN', 'WS-DA-261125-S', 'BTP-SIRO-DUONG', 'NV-BARISTA-01',    1.50, 1480, 1100, '2026-11-25 06:50:00+07', '2026-11-28 06:50:00+07', 26400,  'ACTIVE',  NULL),
    ('SPB-DA-261124-001', 'CN-DITAN', 'WS-DA-261124-S', 'BTP-TRAN-CHAU',  'NV-BARISTA-01',    1.00, 1450, 300,  '2026-11-24 14:00:00+07', '2026-11-24 20:00:00+07', 38300,  'EXPIRED', 'Hết hạn sử dụng, chờ hủy'),
    ('SPB-Q5-261125-001', 'CN-Q5',    'WS-Q5-261125-S', 'BTP-COT-CF',     'NV-BARISTA-Q5-01', 1.00, 980,  620,  '2026-11-25 07:00:00+07', '2026-11-26 07:00:00+07', 175000, 'ACTIVE',  NULL),
    ('SPB-Q5-261125-002', 'CN-Q5',    'WS-Q5-261125-S', 'BTP-TRAN-CHAU',  'NV-BARISTA-Q5-01', 0.50, 700,  450,  '2026-11-25 07:15:00+07', '2026-11-25 13:15:00+07', 19150,  'ACTIVE',  NULL)
) AS v(code, branch_code, shift_code, sp_code, cook_code, cnt, actual, rem, cooked, expires, cost, status, note)
JOIN branch b        ON b.branch_code        = v.branch_code
JOIN work_shift ws   ON ws.shift_code        = v.shift_code
JOIN semi_product sp ON sp.semi_product_code = v.sp_code
JOIN employee e      ON e.employee_code      = v.cook_code;

INSERT INTO semi_product_batch (
    batch_code, branch_id, shift_id, semi_product_id, cooked_by_id, batch_count,
    actual_produced_quantity, remaining_quantity, cooked_at, expires_at, total_cost, status, note
)
SELECT 'SPB-MENU-' || v.branch_key || '-' || sp.semi_product_code,
       b.branch_id, NULL, sp.semi_product_id, e.employee_id,
       q.quantity / sp.batch_standard_output, q.quantity, q.quantity,
       CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + q.shelf_life,
       q.quantity * sp.standard_cost_per_unit, 'ACTIVE',
       'Tồn bán thành phẩm đầu kỳ cho menu.'
FROM (VALUES
    ('DA', 'CN-DITAN', 'NV-BARISTA-01'),
    ('Q5', 'CN-Q5',    'NV-BARISTA-Q5-01')
) AS v(branch_key, branch_code, employee_code)
CROSS JOIN (VALUES
    ('BTP-COT-CF',     5000::numeric, INTERVAL '24 hours'),
    ('BTP-TRA-DEN',   10000::numeric, INTERVAL '12 hours'),
    ('BTP-TRAN-CHAU',  9000::numeric, INTERVAL '6 hours'),
    ('BTP-SIRO-DUONG', 5000::numeric, INTERVAL '72 hours')
) AS q(semi_product_code, quantity, shelf_life)
JOIN branch b ON b.branch_code = v.branch_code
JOIN employee e ON e.employee_code = v.employee_code
JOIN semi_product sp ON sp.semi_product_code = q.semi_product_code;

-- 12.10. Disposals, Audits & Operating Expenses
INSERT INTO inventory_disposal_ticket (ticket_code, branch_id, disposal_time, employee_id, created_by_role, confirmed_by_id,
    shift_id, reason, evidence_image_url, note, processing_status)
SELECT v.code, b.branch_id, v.dt::timestamptz, e.employee_id, 'STAFF', cf.employee_id, ws.shift_id, v.reason, v.img_url, v.note, v.status
FROM (VALUES
    ('IDT-DA-261124-001', 'CN-DITAN', '2026-11-24 21:30:00+07', 'NV-BARISTA-01',    'NV-MANAGER-DIAN', 'WS-DA-261124-S', 'Bánh hết hạn trong ngày và đổ vỡ hộp sữa tươi', 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=600&auto=format&fit=crop&q=80', 'Đã chụp ảnh bằng chứng', 'completed'),
    ('IDT-Q5-261124-001', 'CN-Q5',    '2026-11-24 11:20:00+07', 'NV-BARISTA-Q5-01', 'NV-MANAGER-Q5',   'WS-Q5-261124-S', 'Làm đổ khay trân châu khi chuẩn bị',            'https://images.unsplash.com/photo-1551024575-63b371033873b8?w=600&auto=format&fit=crop&q=80', 'Ghi nhận cảnh báo lần 1', 'recordedWarning')
) AS v(code, branch_code, dt, emp_code, conf_code, shift_code, reason, img_url, note, status)
JOIN branch   b  ON b.branch_code   = v.branch_code
JOIN employee e  ON e.employee_code = v.emp_code
JOIN employee cf ON cf.employee_code = v.conf_code
JOIN work_shift ws ON ws.shift_code = v.shift_code;

INSERT INTO inventory_disposal_detail (ticket_id, batch_id, quantity, unit_cost)
SELECT t.ticket_id, b.batch_id, v.qty, b.unit_cost
FROM (VALUES
    ('IDT-DA-261124-001', 'B-DA-CROISSANT-1122', 5),
    ('IDT-DA-261124-001', 'B-DA-SUATUOI-1120',   1000),
    ('IDT-Q5-261124-001', 'B-Q5-TRANCHAU-1123',  200)
) AS v(tc, bc, qty)
JOIN inventory_disposal_ticket t ON t.ticket_code = v.tc
JOIN inventory_batch b           ON b.batch_code  = v.bc;

UPDATE inventory_disposal_ticket t
SET total_amount = d.total
FROM (SELECT ticket_id, SUM(quantity * unit_cost) AS total FROM inventory_disposal_detail GROUP BY ticket_id) d
WHERE d.ticket_id = t.ticket_id;

INSERT INTO inventory_audit_ticket (ticket_code, branch_id, audit_time, shift_id, employee_id, confirmed_by_id, note, processing_status)
SELECT v.code, b.branch_id, v.at::timestamptz, ws.shift_id, e.employee_id, cf.employee_id, v.note, 'completed'
FROM (VALUES
    ('IAT-DA-261124-001', 'CN-DITAN', '2026-11-24 14:30:00+07', 'WS-DA-261124-S', 'NV-BARISTA-01',    'NV-MANAGER-DIAN', 'Kiểm kê giữa tuần kho Dĩ An'),
    ('IAT-Q5-261124-001', 'CN-Q5',    '2026-11-24 14:40:00+07', 'WS-Q5-261124-S', 'NV-BARISTA-Q5-01', 'NV-MANAGER-Q5',   'Kiểm kê giữa tuần kho Quận 5')
) AS v(code, branch_code, at, shift_code, emp_code, conf_code, note)
JOIN branch   b  ON b.branch_code   = v.branch_code
JOIN work_shift ws ON ws.shift_code = v.shift_code
JOIN employee e  ON e.employee_code = v.emp_code
JOIN employee cf ON cf.employee_code = v.conf_code;

INSERT INTO inventory_audit_detail (ticket_id, batch_id, book_quantity, physical_quantity)
SELECT t.ticket_id, b.batch_id, b.remaining_quantity, v.physical
FROM (VALUES
    ('IAT-DA-261124-001', 'B-DA-ROBUSTA-1120',   15450),
    ('IAT-DA-261124-001', 'B-DA-SUATUOI-1120',   21000),
    ('IAT-DA-261124-001', 'B-DA-SUADAC-1120',    11800),
    ('IAT-DA-261124-001', 'B-DA-CROISSANT-1122', 37),
    ('IAT-DA-261124-001', 'B-DA-TIRAMISU-1122',  31),
    ('IAT-Q5-261124-001', 'B-Q5-ROBUSTA-1123',   2590),
    ('IAT-Q5-261124-001', 'B-Q5-SUADAC-1123',    1700),
    ('IAT-Q5-261124-001', 'B-Q5-MATCHA-1123',    258)
) AS v(tc, bc, physical)
JOIN inventory_audit_ticket t ON t.ticket_code = v.tc
JOIN inventory_batch b        ON b.batch_code  = v.bc;

INSERT INTO operating_expense (expense_code, branch_id, shift_id, paid_by_id, paid_by_name_snapshot, expense_category, title,
    expense_date, amount, payment_method, is_deducted_from_shift_till, note)
SELECT v.code, b.branch_id, ws.shift_id, e.employee_id, e.full_name, v.cat, v.title,
       v.ed::date, v.amount, v.pm, v.deducted, v.note
FROM (VALUES
    ('EXP-DA-261101-RENT',  'CN-DITAN', NULL,             'NV-ADMIN',         'RENT',            'Tiền thuê mặt bằng tháng 11/2026', '2026-11-01', 25000000, 'bankTransfer', FALSE, NULL),
    ('EXP-DA-261105-ELEC',  'CN-DITAN', NULL,             'NV-ADMIN',         'ELECTRICITY',     'Tiền điện tháng 10/2026',          '2026-11-05', 3200000,  'bankTransfer', FALSE, NULL),
    ('EXP-DA-261110-NET',   'CN-DITAN', NULL,             'NV-ADMIN',         'INTERNET',        'Cước Internet cáp quang',          '2026-11-10', 330000,   'bankTransfer', FALSE, NULL),
    ('EXP-DA-261115-OWN',   'CN-DITAN', NULL,             'NV-ADMIN',         'ownerWithdrawal', 'Chủ chuỗi rút lợi nhuận',          '2026-11-15', 10000000, 'bankTransfer', FALSE, 'Rút lợi nhuận tháng 10'),
    ('EXP-DA-261124-ICE',   'CN-DITAN', 'WS-DA-261124-S', 'NV-CASHIER-01',    'OTHER',           'Mua đá viên bổ sung',              '2026-11-24', 80000,    'CASH',         TRUE,  'Chi từ két ca sáng'),
    ('EXP-DA-261124-MAINT', 'CN-DITAN', 'WS-DA-261124-S', 'NV-CASHIER-01',    'MAINTENANCE',     'Sửa vòi nước quầy bar',            '2026-11-24', 120000,   'CASH',         TRUE,  'Chi từ két ca sáng'),
    ('EXP-DA-261124-WASTE', 'CN-DITAN', NULL,             'NV-MANAGER-DIAN',  'lossWaste',       'Hủy bánh Croissant hết hạn',       '2026-11-24', 90000,    'CASH',         FALSE, 'Liên kết phiếu hủy IDT-DA-261124-001'),
    ('EXP-Q5-261101-RENT',  'CN-Q5',    NULL,             'NV-MANAGER-Q5',    'RENT',            'Tiền thuê mặt bằng tháng 11/2026', '2026-11-01', 18000000, 'bankTransfer', FALSE, NULL),
    ('EXP-Q5-261108-WATER', 'CN-Q5',    NULL,             'NV-MANAGER-Q5',    'WATER',           'Tiền nước tháng 10/2026',          '2026-11-08', 380000,   'bankTransfer', FALSE, NULL),
    ('EXP-Q5-261112-MKT',   'CN-Q5',    NULL,             'NV-MANAGER-Q5',    'MARKETING',       'In tờ rơi Black Friday',           '2026-11-12', 1500000,  'bankTransfer', FALSE, NULL),
    ('EXP-Q5-261124-FRUIT', 'CN-Q5',    'WS-Q5-261124-S', 'NV-CASHIER-Q5-01', 'OTHER',           'Mua chanh và gừng gấp',            '2026-11-24', 100000,   'CASH',         TRUE,  'Chi từ két ca sáng')
) AS v(code, branch_code, shift_code, paid_code, cat, title, ed, amount, pm, deducted, note)
JOIN branch   b  ON b.branch_code   = v.branch_code
JOIN employee e  ON e.employee_code = v.paid_code
LEFT JOIN work_shift ws ON ws.shift_code = v.shift_code;

-- 12.11. Invoices & Invoice Details
INSERT INTO invoice (invoice_code, branch_id, shift_id, employee_id, customer_id, promotion_id,
    branch_name_snapshot, employee_code_snapshot, employee_name_snapshot,
    customer_code_snapshot, customer_name_snapshot, customer_phone_snapshot, customer_tier_name_snapshot,
    promotion_code_snapshot, promotion_name_snapshot, applied_discount_source,
    payment_method, cash_received, processing_status, cancel_reason, cancelled_by_id, cancelled_by_name_snapshot, created_at)
SELECT v.code, b.branch_id, ws.shift_id, e.employee_id, c.customer_id, pr.promotion_id,
       b.branch_name, e.employee_code, e.full_name,
       c.customer_code, c.full_name, c.phone_number, mt.tier_name,
       pr.promotion_code, pr.promotion_name, v.src,
       v.pay, v.cash, v.status, v.cancel_reason, cb.employee_id, cb.full_name, v.created::timestamptz
FROM (VALUES
    ('INV-DA-261124-001', 'CN-DITAN', 'WS-DA-261124-S', 'NV-CASHIER-01',    '0909999999', NULL,            'customerTier',     'CASH',         110000, 'paid',      NULL,                      NULL,              '2026-11-24 08:15:00+07'),
    ('INV-DA-261124-002', 'CN-DITAN', 'WS-DA-261124-S', 'NV-CASHIER-01',    NULL,         NULL,            'NONE',             'CASH',         60000,  'paid',      NULL,                      NULL,              '2026-11-24 09:40:00+07'),
    ('INV-DA-261124-003', 'CN-DITAN', 'WS-DA-261124-S', 'NV-CASHIER-01',    NULL,         'PRM-HAPPY-TRA', 'promotionAuto',    'CASH',         40000,  'paid',      NULL,                      NULL,              '2026-11-24 10:20:00+07'),
    ('INV-DA-261124-004', 'CN-DITAN', 'WS-DA-261124-S', 'NV-CASHIER-01',    NULL,         NULL,            'NONE',             'CASH',         40000,  'cancelled', 'Khách đổi ý, hủy món',    'NV-MANAGER-DIAN', '2026-11-24 11:05:00+07'),
    ('INV-DA-261125-001', 'CN-DITAN', 'WS-DA-261125-S', 'NV-CASHIER-01',    NULL,         NULL,            'NONE',             'CASH',         100000, 'paid',      NULL,                      NULL,              '2026-11-25 07:35:00+07'),
    ('INV-Q5-261124-001', 'CN-Q5',    'WS-Q5-261124-S', 'NV-CASHIER-Q5-01', NULL,         NULL,            'NONE',             'CASH',         130000, 'paid',      NULL,                      NULL,              '2026-11-24 09:10:00+07'),
    ('INV-Q5-261124-002', 'CN-Q5',    'WS-Q5-261124-S', 'NV-CASHIER-Q5-01', '0912000006', 'PRM-WELCOME',   'promotionVoucher', 'CASH',         70000,  'paid',      NULL,                      NULL,              '2026-11-24 10:45:00+07'),
    ('INV-Q5-261125-001', 'CN-Q5',    'WS-Q5-261125-S', 'NV-CASHIER-Q5-01', NULL,         NULL,            'NONE',             'CASH',         100000, 'paid',      NULL,                      NULL,              '2026-11-25 08:05:00+07')
) AS v(code, branch_code, shift_code, emp_code, cust_phone, promo_code, src, pay, cash, status, cancel_reason, cancel_by, created)
JOIN branch       b  ON b.branch_code    = v.branch_code
JOIN work_shift   ws ON ws.shift_code    = v.shift_code
JOIN employee     e  ON e.employee_code  = v.emp_code
LEFT JOIN customer c         ON c.phone_number    = v.cust_phone
LEFT JOIN membership_tier mt ON mt.tier_id        = c.tier_id
LEFT JOIN promotion pr       ON pr.promotion_code = v.promo_code
LEFT JOIN employee cb        ON cb.employee_code  = v.cancel_by;

INSERT INTO invoice_detail (invoice_id, product_id, product_code, product_name, size_id, size_name, ice_percentage, sugar_percentage,
    extra_price, unit_price, quantity)
SELECT i.invoice_id, p.product_id, p.product_code, p.product_name, ps.size_id, COALESCE(ps.size_name, 'Standard'),
       v.ice, v.sugar, COALESCE(ps.extra_price, 0), v.unit_price, v.qty
FROM (VALUES
    ('INV-DA-261124-001', 'CF-MILK',        'M',  100, 100, 2, 29000),
    ('INV-DA-261124-001', 'TEA-PEACH',      'L',  70,  50,  1, 35000),
    ('INV-DA-261124-002', 'CF-DEN',         'M',  100, 70,  1, 25000),
    ('INV-DA-261124-002', 'BANH-CROISSANT', NULL, 100, 100, 1, 30000),
    ('INV-DA-261124-003', 'TEA-VAI',        'L',  100, 100, 2, 38000),
    ('INV-DA-261124-003', 'TEA-PEACH',      'M',  50,  50,  1, 35000),
    ('INV-DA-261124-004', 'CF-BACXIU',      'M',  100, 100, 1, 32000),
    ('INV-DA-261125-001', 'TS-TRUYENTHONG', 'L',  70,  70,  2, 35000),
    ('INV-Q5-261124-001', 'CF-MILK',        'M',  100, 100, 1, 32000),
    ('INV-Q5-261124-001', 'TS-MATCHA',      'L',  70,  50,  1, 42000),
    ('INV-Q5-261124-001', 'DX-CHOCO',       'M',  100, 70,  1, 49000),
    ('INV-Q5-261124-002', 'TEA-PEACH',      'M',  100, 100, 2, 38000),
    ('INV-Q5-261125-001', 'CF-BACXIU',      'M',  70,  50,  2, 32000)
) AS v(inv, pc, sc, ice, sugar, qty, unit_price)
JOIN invoice i      ON i.invoice_code = v.inv
JOIN product p      ON p.product_code = v.pc
LEFT JOIN product_size ps ON ps.product_id = p.product_id AND ps.size_code = v.sc;

INSERT INTO invoice_detail_topping (detail_id, topping_id, topping_name_snapshot, quantity, unit_price)
SELECT d.detail_id, t.topping_id, t.topping_name, v.qty, v.price
FROM (VALUES
    ('INV-DA-261124-001', 'TEA-PEACH',      'TOP-TRANCHAU', 1, 7000),
    ('INV-DA-261125-001', 'TS-TRUYENTHONG', 'TOP-TRANCHAU', 2, 7000)
) AS v(inv, pc, tc, qty, price)
JOIN invoice i         ON i.invoice_code = v.inv
JOIN invoice_detail d  ON d.invoice_id   = i.invoice_id AND d.product_code = v.pc
JOIN topping t         ON t.topping_code = v.tc;

-- Cập nhật tổng tiền & giảm giá hóa đơn
UPDATE invoice i
SET total_amount =
      COALESCE((SELECT SUM(d.subtotal) FROM invoice_detail d WHERE d.invoice_id = i.invoice_id), 0)
    + COALESCE((SELECT SUM(tp.subtotal)
                FROM invoice_detail_topping tp
                JOIN invoice_detail d2 ON d2.detail_id = tp.detail_id
                WHERE d2.invoice_id = i.invoice_id), 0)
WHERE i.invoice_code ~ '^INV-(DA|Q5)-2611';

UPDATE invoice i
SET discount_amount = ROUND(i.total_amount * m.pct / 100, 0)
FROM (VALUES
    ('INV-DA-261124-001', 10),   -- hạng GOLD
    ('INV-DA-261124-003', 10),   -- Happy Hour nhóm Trà
    ('INV-Q5-261124-002', 20)    -- voucher WELCOME20
) AS m(code, pct)
WHERE i.invoice_code = m.code;

UPDATE invoice
SET change_amount = GREATEST(cash_received - final_amount, 0)
WHERE payment_method = 'CASH' AND processing_status = 'paid' AND invoice_code ~ '^INV-(DA|Q5)-2611';

-- 12.12. Work Shift Totals
UPDATE work_shift ws
SET total_cash_sales =
        COALESCE((SELECT SUM(i.final_amount) FROM invoice i
                  WHERE i.shift_id = ws.shift_id AND i.processing_status = 'paid' AND i.payment_method = 'CASH'), 0),
    total_bank_turnover =
        COALESCE((SELECT SUM(i.final_amount) FROM invoice i
                  WHERE i.shift_id = ws.shift_id AND i.processing_status = 'paid' AND i.payment_method = 'bankTransfer'), 0),
    total_expense_paid_from_till =
        COALESCE((SELECT SUM(e.amount) FROM operating_expense e
                  WHERE e.shift_id = ws.shift_id
                    AND e.is_deducted_from_shift_till
                    AND e.payment_method = 'CASH'
                    AND e.approval_status = 'APPROVED'
                    AND e.deleted_at IS NULL), 0)
WHERE ws.shift_code IN ('WS-DA-261124-S', 'WS-Q5-261124-S', 'WS-DA-261125-S', 'WS-Q5-261125-S');

UPDATE work_shift
SET actual_balance    = initial_balance + total_cash_sales - total_expense_paid_from_till
                        + (CASE WHEN shift_code = 'WS-Q5-261124-S' THEN -5000 ELSE 0 END),
    difference_amount = CASE WHEN shift_code = 'WS-Q5-261124-S' THEN -5000 ELSE 0 END,
    difference_status = 'NONE'
WHERE shift_status = 'closed' AND shift_code IN ('WS-DA-261124-S', 'WS-Q5-261124-S');

-- 12.13. Audit Trail Logs
INSERT INTO system_audit_log (branch_id, employee_id, action_type, risk_level, entity_name, record_id, description, metadata_json, created_at)
SELECT b.branch_id, e.employee_id, v.action, v.risk, v.entity, v.rec, v.descr, v.meta::jsonb, v.ts::timestamptz
FROM (VALUES
    ('CN-DITAN', 'NV-CASHIER-01',    'LOGIN',                'INFO',    'employee',                  'NV-CASHIER-01',      'Đăng nhập POS thành công',                         '{"method":"PIN"}',                                              '2026-11-24 06:54:00+07'),
    ('CN-DITAN', 'NV-CASHIER-01',    'OPEN_SHIFT',           'INFO',    'work_shift',                'WS-DA-261124-S',     'Mở ca bán hàng, tiền đầu ca 500.000đ',             '{"initial_balance":500000}',                                    '2026-11-24 06:55:00+07'),
    ('CN-DITAN', 'NV-MANAGER-DIAN',  'CANCEL_INVOICE',       'WARNING', 'invoice',                   'INV-DA-261124-004',  'Hủy hóa đơn do khách đổi ý',                       '{"reason":"Khách đổi ý, hủy món","amount":32000}',              '2026-11-24 11:05:00+07'),
    ('CN-DITAN', 'NV-MANAGER-DIAN',  'DISPOSE_INVENTORY',    'WARNING', 'inventory_disposal_ticket', 'IDT-DA-261124-001',  'Hủy bánh hết hạn và sữa tươi đổ vỡ',               '{"total_items":2}',                                             '2026-11-24 21:30:00+07'),
    ('CN-Q5',    'NV-CASHIER-Q5-01', 'CLOSE_SHIFT_DIFFERENCE','DANGER', 'work_shift',                'WS-Q5-261124-S',     'Chênh lệch tiền két -5.000đ khi chốt ca',          '{"difference":-5000,"resolution":"storeExpense"}',              '2026-11-24 15:02:00+07'),
    ('CN-Q5',    'NV-MANAGER-Q5',    'TRANSFER_RECEIVED',    'INFO',    'inventory_transfer_ticket', 'TF-DA-Q5-261123-001','Quận 5 xác nhận nhận hàng chuyển kho từ Dĩ An',    '{"items":14}',                                                  '2026-11-23 11:30:00+07'),
    (NULL,       'NV-ADMIN',         'UPDATE_BRANCH_PRICE',  'INFO',    'branch_product_price',     'CN-Q5',              'Cập nhật giá bán riêng tại Quận 5',               '{"product":"CF-MILK","old_price":29000,"new_price":32000}',     '2026-11-10 09:00:00+07'),
    (NULL,       'NV-ADMIN',         'CREATE_PROMOTION',     'INFO',    'promotion',                 'PRM-BF2026',         'Tạo chương trình Black Friday 2026',              '{"voucher":"BLACKFRIDAY15","discount":15}',                     '2026-11-20 14:00:00+07')
) AS v(branch_code, emp_code, action, risk, entity, rec, descr, meta, ts)
LEFT JOIN branch       b ON b.branch_code   = v.branch_code
LEFT JOIN employee     e ON e.employee_code = v.emp_code;

COMMIT;