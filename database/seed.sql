-- =============================================================================
-- TASConnect Working Capital Platform — Seed Data
-- =============================================================================
-- Populates all master/reference tables required for the platform to operate.
-- Run AFTER schema.sql. All inserts use 'SYSTEM' as created_by_user_id.
-- Uses INSERT OR IGNORE so re-running is safe (idempotent).
-- =============================================================================

PRAGMA foreign_keys = ON;

-- =============================================================================
-- 1. driver_types_master
--    Login driver types (corresponds to the type of entity a user belongs to)
-- =============================================================================
INSERT OR IGNORE INTO driver_types_master (driver_code, driver_name, description, status, created_by_user_id)
VALUES
    ('BUYER',       'Buyer',    'Corporate buyer entity using payable finance products',           'ACTIVE', 'SYSTEM'),
    ('SUPPLIER',    'Supplier', 'Supplier/vendor entity using receivable finance products',        'ACTIVE', 'SYSTEM'),
    ('BANK',        'Bank',     'Multinational bank providing working capital financing',          'ACTIVE', 'SYSTEM'),
    ('TASC',        'TASC',     'Platform operator / tenant administrator (TASConnect)',           'ACTIVE', 'SYSTEM');

-- =============================================================================
-- 2. entity_types_master
--    Classification of entities on the platform
-- =============================================================================
INSERT OR IGNORE INTO entity_types_master (entity_type_code, entity_type_name, description, status, created_by_user_id)
VALUES
    ('BUYER',           'Buyer',                'Large corporate or SME acting as buyer/anchor in payable finance',      'ACTIVE', 'SYSTEM'),
    ('SUPPLIER',        'Supplier',             'Vendor or supplier providing goods/services, using receivable finance', 'ACTIVE', 'SYSTEM'),
    ('BANK',            'Bank',                 'Multinational bank providing working capital finance',                  'ACTIVE', 'SYSTEM'),
    ('TASC',            'TASC',                 'Platform operator entity',                                              'ACTIVE', 'SYSTEM'),
    ('ANCHOR',          'Anchor',               'Large corporate acting as anchor in supply chain finance programs',     'ACTIVE', 'SYSTEM'),
    ('COUNTERPARTY',    'Counterparty',         'Generic counterparty in a financing transaction',                       'ACTIVE', 'SYSTEM'),
    ('DISTRIBUTOR',     'Distributor',          'Distributor in reverse factoring / distributor finance programs',       'ACTIVE', 'SYSTEM');

-- =============================================================================
-- 3. relationship_types_master
--    Allowed relationship types between entities in the hierarchy
-- =============================================================================
INSERT OR IGNORE INTO relationship_types_master (relationship_type_code, relationship_type_name, description, status, created_by_user_id)
VALUES
    ('PARENT_CHILD',            'Parent-Child',                 'Parent entity to child entity (org unit hierarchy)',                        'ACTIVE', 'SYSTEM'),
    ('ANCHOR_SUPPLIER',         'Anchor-Supplier',              'Anchor corporate linked to its supplier in a payable finance program',      'ACTIVE', 'SYSTEM'),
    ('BUYER_SUPPLIER',          'Buyer-Supplier',               'Buyer and supplier commercial relationship',                                'ACTIVE', 'SYSTEM'),
    ('BANK_CLIENT',             'Bank-Client',                  'Bank providing financing services to a client entity',                      'ACTIVE', 'SYSTEM'),
    ('DISTRIBUTOR_NETWORK',     'Distributor Network',          'Anchor to distributor relationship in reverse factoring / dist. finance',   'ACTIVE', 'SYSTEM'),
    ('ANCHOR_COUNTERPARTY',     'Anchor-Counterparty',          'Generic anchor to counterparty relationship',                               'ACTIVE', 'SYSTEM');

-- =============================================================================
-- 4. action_codes_master
--    Workflow and authorization action codes
-- =============================================================================
INSERT OR IGNORE INTO action_codes_master (action_code, action_name, action_group, description, status, created_by_user_id)
VALUES
    ('CREATE',              'Create',               'CRUD',         'Create a new record',                                          'ACTIVE', 'SYSTEM'),
    ('READ',                'Read',                 'CRUD',         'Read / view a record',                                         'ACTIVE', 'SYSTEM'),
    ('UPDATE',              'Update',               'CRUD',         'Update an existing record',                                    'ACTIVE', 'SYSTEM'),
    ('DELETE',              'Delete',               'CRUD',         'Soft-delete a record',                                         'ACTIVE', 'SYSTEM'),
    ('SUBMIT',              'Submit',               'WORKFLOW',     'Submit a record for review or processing',                     'ACTIVE', 'SYSTEM'),
    ('APPROVE',             'Approve',              'WORKFLOW',     'Approve a submitted record',                                   'ACTIVE', 'SYSTEM'),
    ('REJECT',              'Reject',               'WORKFLOW',     'Reject a submitted record',                                    'ACTIVE', 'SYSTEM'),
    ('ACTIVATE',            'Activate',             'WORKFLOW',     'Activate a user or entity',                                    'ACTIVE', 'SYSTEM'),
    ('SUSPEND',             'Suspend',              'WORKFLOW',     'Suspend a user or entity',                                     'ACTIVE', 'SYSTEM'),
    ('FINANCE',             'Finance',              'WORKFLOW',     'Mark a program or instrument as financed',                     'ACTIVE', 'SYSTEM'),
    ('SETTLE',              'Settle',               'WORKFLOW',     'Mark a program or instrument as settled',                      'ACTIVE', 'SYSTEM'),
    ('LOGIN',               'Login',                'AUTH',         'User login action',                                            'ACTIVE', 'SYSTEM'),
    ('LOGOUT',              'Logout',               'AUTH',         'User logout action',                                           'ACTIVE', 'SYSTEM'),
    ('RESET_PASSWORD',      'Reset Password',       'AUTH',         'Password reset via email link',                                'ACTIVE', 'SYSTEM'),
    ('LOCK_USER',           'Lock User',            'AUTH',         'Lock a user account after failed login attempts',              'ACTIVE', 'SYSTEM'),
    ('UNLOCK_USER',         'Unlock User',          'AUTH',         'Unlock a previously locked user account',                     'ACTIVE', 'SYSTEM'),
    ('ACK1_RECEIVE',        'ACK1 Received',        'WORKFLOW',     'First bank acknowledgement received for a program',            'ACTIVE', 'SYSTEM'),
    ('ACK2_RECEIVE',        'ACK2 Received',        'WORKFLOW',     'Second bank acknowledgement received for a program',           'ACTIVE', 'SYSTEM'),
    ('ACK3_RECEIVE',        'ACK3 Received',        'WORKFLOW',     'Third bank acknowledgement received for a program',            'ACTIVE', 'SYSTEM');

INSERT OR IGNORE INTO action_codes_master (action_code, action_name, action_group, description, status, created_by_user_id) VALUES
    ('MARK_READ',    'Mark as Read',               'NOTIFICATION', 'Mark one or more notifications as read',       'ACTIVE', 'SYSTEM'),
    ('MARK_UNREAD',  'Mark as Unread',            'NOTIFICATION', 'Mark one or more notifications as unread',     'ACTIVE', 'SYSTEM'),
    ('EXPORT',       'Export Notifications',      'NOTIFICATION', 'Export notification data to CSV',              'ACTIVE', 'SYSTEM'),
    ('SELECT_ALL',   'Select All Notifications',  'NOTIFICATION', 'Select all visible rows in a list',            'ACTIVE', 'SYSTEM'),
    ('DESELECT_ALL', 'Deselect All Notifications','NOTIFICATION', 'Deselect all selected rows in a list',        'ACTIVE', 'SYSTEM');

-- =============================================================================
-- 5. currencies_master
--    ISO 4217 currencies supported on the platform
-- =============================================================================
INSERT OR IGNORE INTO currencies_master (currency_code, currency_name, currency_symbol, decimal_precision, status, created_by_user_id)
VALUES
    ('USD', 'US Dollar',              '$',    2, 'ACTIVE', 'SYSTEM'),
    ('SGD', 'Singapore Dollar',       'S$',   2, 'ACTIVE', 'SYSTEM'),
    ('EUR', 'Euro',                   '€',    2, 'ACTIVE', 'SYSTEM'),
    ('INR', 'Indian Rupee',           '₹',    2, 'ACTIVE', 'SYSTEM'),
    ('THB', 'Thai Baht',              '฿',    2, 'ACTIVE', 'SYSTEM'),
    ('VND', 'Vietnamese Dong',        '₫',    0, 'ACTIVE', 'SYSTEM'),
    ('CNY', 'Chinese Yuan Renminbi',  '¥',    2, 'ACTIVE', 'SYSTEM'),
    ('HKD', 'Hong Kong Dollar',       'HK$',  2, 'ACTIVE', 'SYSTEM'),
    ('GBP', 'British Pound Sterling', '£',    2, 'ACTIVE', 'SYSTEM'),
    ('AUD', 'Australian Dollar',      'A$',   2, 'ACTIVE', 'SYSTEM'),
    ('JPY', 'Japanese Yen',           '¥',    0, 'ACTIVE', 'SYSTEM'),
    ('MYR', 'Malaysian Ringgit',      'RM',   2, 'ACTIVE', 'SYSTEM'),
    ('IDR', 'Indonesian Rupiah',      'Rp',   0, 'ACTIVE', 'SYSTEM'),
    ('PHP', 'Philippine Peso',        '₱',    2, 'ACTIVE', 'SYSTEM');

-- =============================================================================
-- 6. countries_master
--    ISO 3166-1 alpha-2 country codes for supported operating geographies
-- =============================================================================
INSERT OR IGNORE INTO countries_master (country_code, country_name, region_name, status, created_by_user_id)
VALUES
    ('US', 'United States of America',  'Americas',         'ACTIVE', 'SYSTEM'),
    ('GB', 'United Kingdom',            'Europe',           'ACTIVE', 'SYSTEM'),
    ('DE', 'Germany',                   'Europe',           'ACTIVE', 'SYSTEM'),
    ('SG', 'Singapore',                 'Southeast Asia',   'ACTIVE', 'SYSTEM'),
    ('HK', 'Hong Kong SAR',             'East Asia',        'ACTIVE', 'SYSTEM'),
    ('CN', 'China',                     'East Asia',        'ACTIVE', 'SYSTEM'),
    ('JP', 'Japan',                     'East Asia',        'ACTIVE', 'SYSTEM'),
    ('IN', 'India',                     'South Asia',       'ACTIVE', 'SYSTEM'),
    ('AU', 'Australia',                 'Oceania',          'ACTIVE', 'SYSTEM'),
    ('TH', 'Thailand',                  'Southeast Asia',   'ACTIVE', 'SYSTEM'),
    ('VN', 'Vietnam',                   'Southeast Asia',   'ACTIVE', 'SYSTEM'),
    ('MY', 'Malaysia',                  'Southeast Asia',   'ACTIVE', 'SYSTEM'),
    ('ID', 'Indonesia',                 'Southeast Asia',   'ACTIVE', 'SYSTEM'),
    ('PH', 'Philippines',               'Southeast Asia',   'ACTIVE', 'SYSTEM'),
    ('AE', 'United Arab Emirates',      'Middle East',      'ACTIVE', 'SYSTEM');

-- =============================================================================
-- 7. user_status_master
--    User activation lifecycle states
-- =============================================================================
INSERT OR IGNORE INTO user_status_master
    (user_status_code, user_status_name, status_sequence, is_initial_state, is_terminal_state, description, created_by_user_id)
VALUES
    ('PENDING_ACTIVATION',  'Pending Activation',   1, 1, 0, 'User created but not yet activated via email',         'SYSTEM'),
    ('AWAITING_LOGIN',      'Awaiting Login',        2, 0, 0, 'User activated; has not logged in for the first time', 'SYSTEM'),
    ('ACTIVATED',           'Activated',             3, 0, 0, 'User fully active and able to log in',                 'SYSTEM'),
    ('SUSPENDED',           'Suspended',             4, 0, 1, 'User account suspended; login blocked',                'SYSTEM');

-- =============================================================================
-- 8. instrument_status_master
--    Invoice / credit note lifecycle states
-- =============================================================================
INSERT OR IGNORE INTO instrument_status_master
    (instrument_status_code, instrument_status_name, status_sequence, is_initial_state, is_terminal_state, description, created_by_user_id)
VALUES
    ('AVAILABLE_FOR_FINANCE',   'Available for Finance',    1, 1, 0, 'Instrument uploaded and eligible for finance submission',  'SYSTEM'),
    ('PENDING_APPROVAL',        'Pending Approval',         2, 0, 0, 'Instrument submitted; awaiting counterparty approval',     'SYSTEM'),
    ('APPROVED',                'Approved',                 3, 0, 0, 'Instrument approved by counterparty',                     'SYSTEM'),
    ('SUBMITTED',               'Submitted',                4, 0, 0, 'Instrument submitted to bank for financing',               'SYSTEM'),
    ('FINANCED',                'Financed',                 5, 0, 0, 'Instrument financed by the bank',                         'SYSTEM'),
    ('SETTLED',                 'Settled',                  6, 0, 1, 'Instrument fully settled; terminal state',                 'SYSTEM');

-- =============================================================================
-- 9. program_status_master
--    Program lifecycle states
-- =============================================================================
INSERT OR IGNORE INTO program_status_master
    (program_status_code, program_status_name, status_sequence, is_initial_state, is_terminal_state, description, created_by_user_id)
VALUES
    ('CREATED',         'Created',          1, 1, 0, 'Program record created in the system',                    'SYSTEM'),
    ('SUBMITTED',       'Submitted',        2, 0, 0, 'Program submitted to bank for processing',                'SYSTEM'),
    ('ACK1_RECEIVED',   'ACK1 Received',    3, 0, 0, 'First acknowledgement received from bank',                'SYSTEM'),
    ('ACK2_RECEIVED',   'ACK2 Received',    4, 0, 0, 'Second acknowledgement received from bank',               'SYSTEM'),
    ('ACK3_RECEIVED',   'ACK3 Received',    5, 0, 0, 'Third acknowledgement received from bank',                'SYSTEM'),
    ('FINANCED',        'Financed',         6, 0, 0, 'Program financed by bank',                                'SYSTEM'),
    ('SETTLED',         'Settled',          7, 0, 1, 'Program fully settled; terminal state',                   'SYSTEM');

-- =============================================================================
-- 10. roles
--     Platform role catalogue
-- =============================================================================
INSERT OR IGNORE INTO roles (role_code, role_name, role_description, role_category, status, created_by_user_id)
VALUES
    ('TENANT_ADMIN',        'Tenant Admin',         'Platform-level administrator managing tenants, entities, and configurations', 'ADMIN',    'ACTIVE', 'SYSTEM'),
    ('BANK_USER',           'Bank User',            'Bank employee managing financing requests, programs, and approvals',          'BANK',     'ACTIVE', 'SYSTEM'),
    ('ANCHOR_ADMIN',        'Anchor Admin',         'Anchor corporate administrator managing counterparty onboarding and programs','CORPORATE','ACTIVE', 'SYSTEM'),
    ('COUNTERPARTY_USER',   'Counterparty User',    'Supplier/distributor user uploading instruments and tracking financing',      'CORPORATE','ACTIVE', 'SYSTEM');

-- =============================================================================
-- 11. products
--     Working capital product catalogue
--     product_id uses short deterministic UUIDs for seed data readability
-- =============================================================================
INSERT OR IGNORE INTO products
    (product_id, product_code, product_name, product_family, product_variant, description, status, created_by_user_id)
VALUES
    ('prod-pf-dd-0001',  'PF_DD',       'Dynamic Discounting',          'Payable Finance',      'Dynamic Discounting',          'Buyer-initiated early payment discount program',                                   'ACTIVE', 'SYSTEM'),
    ('prod-pf-if-0001',  'PF_IF',       'Invoice Financing',            'Payable Finance',      'Invoice Financing',            'Bank-funded financing against approved payables',                                 'ACTIVE', 'SYSTEM'),
    ('prod-pf-hy-0001',  'PF_HY',       'Hybrid Payable Finance',       'Payable Finance',      'Hybrid',                       'Combination of dynamic discounting and invoice financing',                        'ACTIVE', 'SYSTEM'),
    ('prod-rf-fa-0001',  'RF_FACT',     'Factoring',                    'Receivable Finance',   'Factoring',                    'Supplier sells receivables to a bank/factor for early payment',                   'ACTIVE', 'SYSTEM'),
    ('prod-rf-rf-0001',  'RF_REV_FACT', 'Reverse Factoring',            'Receivable Finance',   'Reverse Factoring',            'Buyer-led reverse factoring / distributor financing program',                     'ACTIVE', 'SYSTEM'),
    ('prod-rf-ro-0001',  'RF_RO',       'Receivable Optimization',      'Receivable Finance',   'Receivable Optimization',      'Optimization of receivables portfolio for improved cash flow',                    'ACTIVE', 'SYSTEM'),
    ('prod-po-fn-0001',  'PO_FIN',      'Purchase Order Financing',     'Purchase Order',       'Purchase Order Financing',     'Pre-shipment financing against purchase orders for suppliers',                    'ACTIVE', 'SYSTEM');

-- =============================================================================
-- END OF SEED DATA
-- =============================================================================
-- Tables seeded: 11 master/reference tables
-- To verify counts after loading:
--   SELECT 'driver_types_master',  COUNT(*) FROM driver_types_master
--   UNION ALL SELECT 'entity_types_master',  COUNT(*) FROM entity_types_master
--   UNION ALL SELECT 'relationship_types_master', COUNT(*) FROM relationship_types_master
--   UNION ALL SELECT 'action_codes_master', COUNT(*) FROM action_codes_master
--   UNION ALL SELECT 'currencies_master', COUNT(*) FROM currencies_master
--   UNION ALL SELECT 'countries_master',  COUNT(*) FROM countries_master
--   UNION ALL SELECT 'user_status_master', COUNT(*) FROM user_status_master
--   UNION ALL SELECT 'instrument_status_master', COUNT(*) FROM instrument_status_master
--   UNION ALL SELECT 'program_status_master', COUNT(*) FROM program_status_master
--   UNION ALL SELECT 'roles', COUNT(*) FROM roles
--   UNION ALL SELECT 'products', COUNT(*) FROM products;
-- =============================================================================
