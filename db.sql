-- 0. HÀM TRIGGER TỰ ĐỘNG CẬP NHẬT updatedAt DÙNG CHUNG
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
    tax_code VARCHAR(50),
    legal_entity_name VARCHAR(255),
    tax_declaration_model VARCHAR(20) NOT NULL DEFAULT 'DEDUCTION' CHECK (
        tax_declaration_model IN ('DEDUCTION', 'DIRECT')
    ),
    tax_period_type VARCHAR(20) NOT NULL DEFAULT 'QUARTER' CHECK (
        tax_period_type IN ('QUARTER', 'MONTH')
    ),
    default_vat_rate NUMERIC(5, 2) NOT NULL DEFAULT 8.00 CHECK (default_vat_rate >= 0),
    is_prices_vat_inclusive BOOLEAN NOT NULL DEFAULT TRUE,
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

CREATE TABLE pos_terminal (
    terminal_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    terminal_code VARCHAR(50) NOT NULL UNIQUE,
    terminal_number INT NOT NULL DEFAULT 1,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    terminal_name VARCHAR(100) NOT NULL,
    hardware_mac_address VARCHAR(100),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_branch_terminal_number UNIQUE (branch_id, terminal_number)
);

CREATE TRIGGER set_timestamp_pos_terminal BEFORE UPDATE ON pos_terminal FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

-- ==============================================================================
-- 2. NHÓM PHÂN QUYỀN ĐƠN GIẢN (SIMPLE RBAC THEO PLATFORM)
-- ==============================================================================

CREATE TABLE role (
    role_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role_code VARCHAR(50) NOT NULL UNIQUE, -- 'ADMIN', 'MANAGER', 'CASHIER', 'BARISTA'
    role_name VARCHAR(100) NOT NULL, -- 'Chủ chuỗi', 'Quản lý', 'Thu ngân', 'Pha chế'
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
    tax_code VARCHAR(50),
    default_vat_rate NUMERIC(5, 2) NOT NULL DEFAULT 8.00 CHECK (default_vat_rate >= 0),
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
    default_input_vat_rate NUMERIC(5, 2) NOT NULL DEFAULT 8.00 CHECK (default_input_vat_rate >= 0),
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
    output_vat_rate NUMERIC(5, 2) NOT NULL DEFAULT 8.00 CHECK (output_vat_rate >= 0),
    product_type VARCHAR(50) NOT NULL CHECK (product_type IN ('packaged', 'processed')),
    image_url TEXT,

-- Dành cho sản phẩm đóng gói/lon/chai có sẵn (nếu là món pha chế thì NULL vì tính theo size)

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
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_emp_date_shift UNIQUE (
        employee_id,
        work_date,
        shift_name
    )
);

CREATE TRIGGER set_timestamp_shift_schedule BEFORE UPDATE ON shift_schedule FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE work_shift (
    shift_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    shift_code VARCHAR(50) NOT NULL UNIQUE,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    terminal_id INT REFERENCES pos_terminal (terminal_id) ON DELETE SET NULL,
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
            'deductSalary',
            'storeExpense',
            'refundCustomer'
        )
    ),
    total_cash_sales NUMERIC(18, 2) DEFAULT 0,
    total_bank_turnover NUMERIC(18, 2) DEFAULT 0,
    total_wallet_turnover NUMERIC(18, 2) DEFAULT 0,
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
    verified_status VARCHAR(20) NOT NULL CHECK (
        verified_status IN (
            'SUCCESS',
            'FAILED',
            'bypassAdmin'
        )
    ),
    confidence_score NUMERIC(5, 2) CHECK (
        confidence_score >= 0
        AND confidence_score <= 100
    ),
    liveness_passed BOOLEAN NOT NULL DEFAULT FALSE,
    snapshot_image_url TEXT,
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

CREATE TABLE supplier_ingredient (
    supplier_ingredient_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    supplier_id INT NOT NULL REFERENCES supplier (supplier_id) ON DELETE CASCADE,
    ingredient_id INT NOT NULL REFERENCES ingredient (ingredient_id) ON DELETE CASCADE,
    unit_cost NUMERIC(18, 2) NOT NULL CHECK (unit_cost >= 0),
    effective_date DATE NOT NULL DEFAULT currentDate,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

CREATE TRIGGER set_timestamp_supplier_ingredient BEFORE UPDATE ON supplier_ingredient FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE TABLE topping (
    topping_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    topping_code VARCHAR(50) NOT NULL UNIQUE,
    topping_name VARCHAR(100) NOT NULL,
    price NUMERIC(18, 2) NOT NULL CHECK (price >= 0),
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
-- 6. NHÓM QUẢN LÝ KHO ĐA CHI NHÁNH & THUẾ ĐẦU VÀO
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
    supplier_tax_code_snapshot VARCHAR(50),
    employee_name_snapshot VARCHAR(100),
    has_vat_invoice BOOLEAN NOT NULL DEFAULT TRUE,
    vat_invoice_number VARCHAR(100),
    vat_invoice_series VARCHAR(50),
    vat_invoice_date DATE,
    vat_rate NUMERIC(5, 2) NOT NULL DEFAULT 8.00 CHECK (vat_rate >= 0),
    subtotal_before_tax NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (subtotal_before_tax >= 0),
    vat_amount NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (vat_amount >= 0),
    total_amount NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    payment_status VARCHAR(20) NOT NULL DEFAULT 'UNPAID' CHECK (
        payment_status IN (
            'UNPAID',
            'partiallyPaid',
            'PAID'
        )
    ),
    processing_status VARCHAR(50) NOT NULL DEFAULT 'completed' CHECK (
        processing_status IN (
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

CREATE INDEX idx_import_ticket_vat ON inventory_import_ticket (has_vat_invoice, import_time);

CREATE TABLE inventory_batch (
    batch_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    batch_code VARCHAR(50) NOT NULL UNIQUE,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    ticket_id INT NOT NULL REFERENCES inventory_import_ticket (ticket_id) ON DELETE CASCADE,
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
    vat_rate NUMERIC(5, 2) NOT NULL DEFAULT 8.00 CHECK (vat_rate >= 0),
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

-- ==============================================================================
-- 7. NHÓM BÁN HÀNG (POS, INVOICE & CHI TIẾT ĐÁ/ĐƯỜNG/TOPPING)
-- ==============================================================================

CREATE TABLE invoice (
    invoice_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    invoice_code VARCHAR(50) NOT NULL UNIQUE,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    terminal_id INT REFERENCES pos_terminal (terminal_id) ON DELETE SET NULL,
    shift_id INT REFERENCES work_shift (shift_id) ON DELETE SET NULL,
    employee_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    customer_id INT REFERENCES customer (customer_id) ON DELETE SET NULL,
    promotion_id INT DEFAULT NULL REFERENCES promotion (promotion_id) ON DELETE SET NULL,
    branch_name_snapshot VARCHAR(255) NOT NULL,
    branch_tax_code_snapshot VARCHAR(50), -- Giữ lại bảo toàn pháp lý khi chi nhánh đổi MST/chủ sở hữu
    employee_code_snapshot VARCHAR(50),
    employee_name_snapshot VARCHAR(100),
    customer_code_snapshot VARCHAR(50),
    customer_name_snapshot VARCHAR(100),
    customer_phone_snapshot VARCHAR(20), -- Giữ lại tra cứu nhanh và bảo vệ quyền lợi khách khi đổi SĐT
    customer_tier_name_snapshot VARCHAR(50), -- Giữ lại giải trình mức chiết khấu áp dụng lúc xuất hóa đơn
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
    is_vat_inclusive BOOLEAN NOT NULL DEFAULT TRUE,
    vat_rate NUMERIC(5, 2) NOT NULL DEFAULT 8.00 CHECK (vat_rate >= 0),
    pre_tax_amount NUMERIC(18, 2) NOT NULL DEFAULT 0,
    vat_amount NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (vat_amount >= 0),
    manual_discount_reason TEXT,
    payment_method VARCHAR(50) NOT NULL DEFAULT 'CASH' CHECK (
        payment_method IN (
            'CASH',
            'bankTransfer',
            'WALLET',
            'SPLIT'
        )
    ),
    cash_received NUMERIC(18, 2) DEFAULT 0 CHECK (cash_received >= 0),
    change_amount NUMERIC(18, 2) DEFAULT 0 CHECK (change_amount >= 0),
    cancel_reason TEXT,
    cancelled_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    cancelled_by_name_snapshot VARCHAR(100),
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

CREATE INDEX idx_invoice_tax_query ON invoice (branch_id, created_at)
WHERE
    processing_status = 'paid';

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
    vat_rate NUMERIC(5, 2) NOT NULL DEFAULT 8.00 CHECK (vat_rate >= 0),
    vat_amount NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (vat_amount >= 0),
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
    quantity NUMERIC(10, 2) NOT NULL CHECK (quantity > 0),
    unit_cost NUMERIC(18, 2) NOT NULL CHECK (unit_cost >= 0),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 9. NHÓM KIỂM KÊ KHO (AUDIT)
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
    physical_quantity NUMERIC(10, 2) NOT NULL CHECK (physical_quantity >= 0),
    difference_quantity NUMERIC(10, 2) GENERATED ALWAYS AS (
        physical_quantity - book_quantity
    ) STORED,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 10. NHÓM BÀN GIAO & ĐỐI SOÁT THEO CA TỪ POS (WIP HANDOVER)
-- ==============================================================================

CREATE TABLE shift_ingredient_handover (
    handover_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    shift_id INT NOT NULL REFERENCES work_shift (shift_id) ON DELETE CASCADE,
    ingredient_id INT NOT NULL REFERENCES ingredient (ingredient_id) ON DELETE RESTRICT,
    ingredient_name_snapshot VARCHAR(255),
    opening_stock NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (opening_stock >= 0),
    closing_stock NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (closing_stock >= 0),
    exported_stock NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (exported_stock >= 0),
    theoretical_used NUMERIC(10, 2) NOT NULL DEFAULT 0,
    actual_used NUMERIC(10, 2) NOT NULL DEFAULT 0,
    difference NUMERIC(10, 2) GENERATED ALWAYS AS (
        actual_used - theoretical_used
    ) STORED,
    is_over_tolerance BOOLEAN NOT NULL DEFAULT FALSE,
    employee_explanation TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_sih BEFORE UPDATE ON shift_ingredient_handover FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

-- ==============================================================================
-- 11. NHÓM CHI PHÍ VẬN HÀNH & RÚT KÉT (OPEX & OWNER WITHDRAWAL)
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
    expense_date DATE NOT NULL DEFAULT currentDate,
    has_vat_invoice BOOLEAN NOT NULL DEFAULT FALSE,
    vat_invoice_number VARCHAR(100),
    vat_rate NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (vat_rate >= 0),
    pre_tax_amount NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (pre_tax_amount >= 0),
    vat_amount NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (vat_amount >= 0),
    amount NUMERIC(18, 2) NOT NULL CHECK (amount > 0),
    payment_method VARCHAR(50) NOT NULL DEFAULT 'CASH' CHECK (
        payment_method IN ('CASH', 'bankTransfer')
    ),
    is_deducted_from_shift_till BOOLEAN NOT NULL DEFAULT TRUE,
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_operating_expense BEFORE UPDATE ON operating_expense FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_expense_branch_date ON operating_expense (branch_id, expense_date DESC);

CREATE INDEX idx_expense_shift ON operating_expense (shift_id);

CREATE INDEX idx_expense_vat ON operating_expense (has_vat_invoice, expense_date);

-- ==============================================================================
-- 12. NHÓM QUẢN LÝ KỲ KÊ KHAI & QUYẾT TOÁN THUẾ VAT (TAX SETTLEMENT)
-- ==============================================================================

CREATE TABLE tax_period_settlement (
    settlement_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    settlement_code VARCHAR(50) NOT NULL UNIQUE,
    branch_id INT REFERENCES branch (branch_id) ON DELETE CASCADE,
    tax_year INT NOT NULL,
    period_type VARCHAR(20) NOT NULL CHECK (
        period_type IN ('QUARTER', 'MONTH')
    ),
    period_code VARCHAR(20) NOT NULL,
    period_label VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    deadline DATE NOT NULL,
    total_taxable_revenue NUMERIC(18, 2) NOT NULL DEFAULT 0,
    output_vat_amount NUMERIC(18, 2) NOT NULL DEFAULT 0,
    input_vat_amount NUMERIC(18, 2) NOT NULL DEFAULT 0,
    net_vat_payable NUMERIC(18, 2) GENERATED ALWAYS AS (
        GREATEST(
            0,
            output_vat_amount - input_vat_amount
        )
    ) STORED,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (
        payment_status IN ('PENDING', 'PAID', 'OVERDUE')
    ),
    paid_at TIMESTAMP WITH TIME ZONE,
    bank_transaction_reference VARCHAR(100),
    confirmed_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_tax_period UNIQUE (
        branch_id,
        tax_year,
        period_code
    )
);

CREATE TRIGGER set_timestamp_tax_settlement BEFORE UPDATE ON tax_period_settlement FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX idx_tax_settlement_lookup ON tax_period_settlement (
    tax_year,
    period_code,
    payment_status
);

-- ==============================================================================
-- 13. NHÓM NHẬT KÝ KIỂM TOÁN HỆ THỐNG TOÀN CHUỖI (AUDIT TRAIL LOG)
-- ==============================================================================

CREATE TABLE system_audit_log (
    log_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    branch_id INT REFERENCES branch (branch_id) ON DELETE SET NULL,
    terminal_id INT REFERENCES pos_terminal (terminal_id) ON DELETE SET NULL,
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