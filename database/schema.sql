-- =============================================================================
-- TASConnect Working Capital Platform — SQLite Database Schema
-- =============================================================================
-- Source: TASCDemoPrep DB Design instructions 12-April-26.docx
--         working_capital_database_design.xlsx (28 sheets)
--         README.md (session / password-reset requirements)
--
-- Creation order respects all FK dependencies.
-- All tables carry full audit columns and soft-delete support.
-- =============================================================================

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- =============================================================================
-- GROUP 1 — MASTER / REFERENCE TABLES
-- (no FKs to domain tables; must be created first)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. driver_types_master
--    Master table for login driver types.
--    Seed values: BUYER, SUPPLIER, BANK, TASC
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS driver_types_master (
    driver_code                 TEXT        NOT NULL,
    driver_name                 TEXT        NOT NULL,
    description                 TEXT,
    status                      TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_driver_types_master PRIMARY KEY (driver_code),
    CONSTRAINT uq_driver_types_master_name UNIQUE (driver_name)
);

CREATE INDEX IF NOT EXISTS idx_driver_types_master_status
    ON driver_types_master (status, is_deleted);

-- -----------------------------------------------------------------------------
-- 2. entity_types_master
--    Master table for entity types.
--    Seed values: BUYER, SUPPLIER, BANK, TASC, ANCHOR, COUNTERPARTY, DISTRIBUTOR
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS entity_types_master (
    entity_type_code            TEXT        NOT NULL,
    entity_type_name            TEXT        NOT NULL,
    description                 TEXT,
    status                      TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_entity_types_master PRIMARY KEY (entity_type_code),
    CONSTRAINT uq_entity_types_master_name UNIQUE (entity_type_name)
);

CREATE INDEX IF NOT EXISTS idx_entity_types_master_status
    ON entity_types_master (status, is_deleted);

-- -----------------------------------------------------------------------------
-- 3. relationship_types_master
--    Master table for allowed entity relationship types.
--    Seed: PARENT_CHILD, ANCHOR_SUPPLIER, BUYER_SUPPLIER, BANK_CLIENT,
--          DISTRIBUTOR_NETWORK
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS relationship_types_master (
    relationship_type_code      TEXT        NOT NULL,
    relationship_type_name      TEXT        NOT NULL,
    description                 TEXT,
    status                      TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_relationship_types_master PRIMARY KEY (relationship_type_code),
    CONSTRAINT uq_relationship_types_master_name UNIQUE (relationship_type_name)
);

CREATE INDEX IF NOT EXISTS idx_relationship_types_master_status
    ON relationship_types_master (status, is_deleted);

-- -----------------------------------------------------------------------------
-- 4. action_codes_master
--    Master table for workflow and authorization actions.
--    Seed: CREATE, UPDATE, SUBMIT, APPROVE, REJECT, ACTIVATE, SUSPEND,
--          FINANCE, SETTLE, LOGIN, LOGOUT, RESET_PASSWORD
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS action_codes_master (
    action_code                 TEXT        NOT NULL,
    action_name                 TEXT        NOT NULL,
    action_group                TEXT,
    description                 TEXT,
    status                      TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_action_codes_master PRIMARY KEY (action_code),
    CONSTRAINT uq_action_codes_master_name UNIQUE (action_name)
);

CREATE INDEX IF NOT EXISTS idx_action_codes_master_status
    ON action_codes_master (status, is_deleted);
CREATE INDEX IF NOT EXISTS idx_action_codes_master_group
    ON action_codes_master (action_group, is_deleted);

-- -----------------------------------------------------------------------------
-- 5. currencies_master
--    Master table for allowed currencies.
--    Seed: USD, SGD, EUR, INR, THB, VND, CNY, HKD, GBP
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS currencies_master (
    currency_code               TEXT        NOT NULL,
    currency_name               TEXT        NOT NULL,
    currency_symbol             TEXT,
    decimal_precision           INTEGER     NOT NULL DEFAULT 2,
    status                      TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_currencies_master PRIMARY KEY (currency_code),
    CONSTRAINT uq_currencies_master_name UNIQUE (currency_name)
);

CREATE INDEX IF NOT EXISTS idx_currencies_master_status
    ON currencies_master (status, is_deleted);

-- -----------------------------------------------------------------------------
-- 6. countries_master
--    Master table for countries.
--    Seed: US, SG, IN, TH, VN, CN, GB, HK, AU, JP, MY, ID, PH
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS countries_master (
    country_code                TEXT        NOT NULL,
    country_name                TEXT        NOT NULL,
    region_name                 TEXT,
    status                      TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_countries_master PRIMARY KEY (country_code),
    CONSTRAINT uq_countries_master_name UNIQUE (country_name)
);

CREATE INDEX IF NOT EXISTS idx_countries_master_status
    ON countries_master (status, is_deleted);
CREATE INDEX IF NOT EXISTS idx_countries_master_region
    ON countries_master (region_name, is_deleted);

-- -----------------------------------------------------------------------------
-- 7. user_status_master
--    Master table for user activation lifecycle states.
--    Seed (sequence order): PENDING_ACTIVATION(1), AWAITING_LOGIN(2),
--                           ACTIVATED(3), SUSPENDED(4)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_status_master (
    user_status_code            TEXT        NOT NULL,
    user_status_name            TEXT        NOT NULL,
    status_sequence             INTEGER     NOT NULL,
    is_initial_state            INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_initial_state IN (0, 1)),
    is_terminal_state           INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_terminal_state IN (0, 1)),
    description                 TEXT,
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_user_status_master PRIMARY KEY (user_status_code),
    CONSTRAINT uq_user_status_master_name UNIQUE (user_status_name)
);

CREATE INDEX IF NOT EXISTS idx_user_status_master_seq
    ON user_status_master (status_sequence);

-- -----------------------------------------------------------------------------
-- 8. instrument_status_master
--    Master table for invoice/credit-note lifecycle states.
--    Seed: AVAILABLE_FOR_FINANCE(1), PENDING_APPROVAL(2), APPROVED(3),
--          SUBMITTED(4), FINANCED(5), SETTLED(6)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS instrument_status_master (
    instrument_status_code      TEXT        NOT NULL,
    instrument_status_name      TEXT        NOT NULL,
    status_sequence             INTEGER     NOT NULL,
    is_initial_state            INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_initial_state IN (0, 1)),
    is_terminal_state           INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_terminal_state IN (0, 1)),
    description                 TEXT,
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_instrument_status_master PRIMARY KEY (instrument_status_code),
    CONSTRAINT uq_instrument_status_master_name UNIQUE (instrument_status_name)
);

CREATE INDEX IF NOT EXISTS idx_instrument_status_master_seq
    ON instrument_status_master (status_sequence);

-- -----------------------------------------------------------------------------
-- 9. program_status_master
--    Master table for program lifecycle states.
--    Seed: CREATED(1), SUBMITTED(2), ACK1_RECEIVED(3), ACK2_RECEIVED(4),
--          ACK3_RECEIVED(5), FINANCED(6), SETTLED(7)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS program_status_master (
    program_status_code         TEXT        NOT NULL,
    program_status_name         TEXT        NOT NULL,
    status_sequence             INTEGER     NOT NULL,
    is_initial_state            INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_initial_state IN (0, 1)),
    is_terminal_state           INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_terminal_state IN (0, 1)),
    description                 TEXT,
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_program_status_master PRIMARY KEY (program_status_code),
    CONSTRAINT uq_program_status_master_name UNIQUE (program_status_name)
);

CREATE INDEX IF NOT EXISTS idx_program_status_master_seq
    ON program_status_master (status_sequence);

-- -----------------------------------------------------------------------------
-- 10. roles
--     Master role catalogue.
--     Seed: TENANT_ADMIN, BANK_USER, ANCHOR_ADMIN, COUNTERPARTY_USER
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
    role_code                   TEXT        NOT NULL,
    role_name                   TEXT        NOT NULL,
    role_description            TEXT,
    role_category               TEXT,
    status                      TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_roles PRIMARY KEY (role_code),
    CONSTRAINT uq_roles_name UNIQUE (role_name)
);

CREATE INDEX IF NOT EXISTS idx_roles_status
    ON roles (status, is_deleted);
CREATE INDEX IF NOT EXISTS idx_roles_category
    ON roles (role_category, is_deleted);

-- -----------------------------------------------------------------------------
-- 11. products
--     Master table for working capital products.
--     Seed: PF_DD, PF_IF, PF_HY, RF_FACT, RF_REV_FACT, RF_RO, PO_FIN
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
    product_id                  TEXT        NOT NULL,
    product_code                TEXT        NOT NULL,
    product_name                TEXT        NOT NULL,
    product_family              TEXT        NOT NULL,
    product_variant             TEXT        NOT NULL,
    description                 TEXT,
    status                      TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_products PRIMARY KEY (product_id),
    CONSTRAINT uq_products_code UNIQUE (product_code)
);

CREATE INDEX IF NOT EXISTS idx_products_family
    ON products (product_family, is_deleted);
CREATE INDEX IF NOT EXISTS idx_products_status
    ON products (status, is_deleted);

-- =============================================================================
-- GROUP 2 — ENTITY & ACCESS TABLES
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 12. entities
--     Master table for all legal/commercial entities on the platform.
--     FK → entity_types_master, countries_master
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS entities (
    entity_id                   TEXT        NOT NULL,
    entity_code                 TEXT        NOT NULL,
    entity_name                 TEXT        NOT NULL,
    entity_description          TEXT,
    entity_type_code            TEXT        NOT NULL,
    registration_number         TEXT,
    tax_identifier              TEXT,
    primary_contact_name        TEXT,
    secondary_contact_name      TEXT,
    contact_phone               TEXT,
    email_id                    TEXT,
    website_url                 TEXT,
    address_line_1              TEXT,
    address_line_2              TEXT,
    city                        TEXT,
    state_province              TEXT,
    postal_code                 TEXT,
    country_code                TEXT,
    status                      TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_entities PRIMARY KEY (entity_id),
    CONSTRAINT uq_entities_code UNIQUE (entity_code),
    CONSTRAINT fk_entities_entity_type FOREIGN KEY (entity_type_code)
        REFERENCES entity_types_master (entity_type_code),
    CONSTRAINT fk_entities_country FOREIGN KEY (country_code)
        REFERENCES countries_master (country_code)
);

CREATE INDEX IF NOT EXISTS idx_entities_entity_type
    ON entities (entity_type_code, is_deleted);
CREATE INDEX IF NOT EXISTS idx_entities_country
    ON entities (country_code, is_deleted);
CREATE INDEX IF NOT EXISTS idx_entities_status
    ON entities (status, is_deleted);

-- -----------------------------------------------------------------------------
-- 13. role_permissions
--     Authorization matrix mapping roles to resources and actions.
--     UNIQUE(role_code, resource_code, action_code)
--     FK → roles, action_codes_master
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS role_permissions (
    role_permission_pk          INTEGER     NOT NULL,
    role_code                   TEXT        NOT NULL,
    resource_code               TEXT        NOT NULL,
    resource_name               TEXT,
    action_code                 TEXT        NOT NULL,
    action_name                 TEXT,
    is_allowed                  INTEGER     NOT NULL DEFAULT 1
                                    CHECK (is_allowed IN (0, 1)),
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_role_permissions PRIMARY KEY (role_permission_pk AUTOINCREMENT),
    CONSTRAINT uq_role_permissions UNIQUE (role_code, resource_code, action_code),
    CONSTRAINT fk_role_permissions_role FOREIGN KEY (role_code)
        REFERENCES roles (role_code),
    CONSTRAINT fk_role_permissions_action FOREIGN KEY (action_code)
        REFERENCES action_codes_master (action_code)
);

CREATE INDEX IF NOT EXISTS idx_role_permissions_role
    ON role_permissions (role_code, is_deleted);
CREATE INDEX IF NOT EXISTS idx_role_permissions_resource
    ON role_permissions (resource_code, is_deleted);

-- -----------------------------------------------------------------------------
-- 14. entity_roles
--     Roles enabled for an entity.
--     UNIQUE(entity_id, role_code)
--     FK → entities, roles
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS entity_roles (
    entity_role_pk              INTEGER     NOT NULL,
    entity_id                   TEXT        NOT NULL,
    role_code                   TEXT        NOT NULL,
    role_scope                  TEXT,
    status                      TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_entity_roles PRIMARY KEY (entity_role_pk AUTOINCREMENT),
    CONSTRAINT uq_entity_roles UNIQUE (entity_id, role_code),
    CONSTRAINT fk_entity_roles_entity FOREIGN KEY (entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_entity_roles_role FOREIGN KEY (role_code)
        REFERENCES roles (role_code)
);

CREATE INDEX IF NOT EXISTS idx_entity_roles_entity
    ON entity_roles (entity_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_entity_roles_role
    ON entity_roles (role_code, is_deleted);

-- -----------------------------------------------------------------------------
-- 15. driver_users
--     Authentication and login-driver table.
--     One user belongs to exactly one entity and has one role.
--     UNIQUE(user_id), UNIQUE(user_email)
--     FK → roles, driver_types_master, entities, user_status_master
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS driver_users (
    driver_user_pk              INTEGER     NOT NULL,
    user_id                     TEXT        NOT NULL,
    user_email                  TEXT        NOT NULL,
    password_hash               TEXT        NOT NULL,
    password_salt               TEXT,
    user_role_code              TEXT        NOT NULL,
    driver_code                 TEXT        NOT NULL,
    entity_id                   TEXT        NOT NULL,
    user_status_code            TEXT        NOT NULL,
    last_login_at               DATETIME,
    failed_login_count          INTEGER     NOT NULL DEFAULT 0,
    is_locked                   INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_locked IN (0, 1)),
    locked_at                   DATETIME,
    password_last_changed_at    DATETIME,
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_driver_users PRIMARY KEY (driver_user_pk AUTOINCREMENT),
    CONSTRAINT uq_driver_users_user_id UNIQUE (user_id),
    CONSTRAINT uq_driver_users_email UNIQUE (user_email),
    CONSTRAINT fk_driver_users_role FOREIGN KEY (user_role_code)
        REFERENCES roles (role_code),
    CONSTRAINT fk_driver_users_driver FOREIGN KEY (driver_code)
        REFERENCES driver_types_master (driver_code),
    CONSTRAINT fk_driver_users_entity FOREIGN KEY (entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_driver_users_status FOREIGN KEY (user_status_code)
        REFERENCES user_status_master (user_status_code)
);

CREATE INDEX IF NOT EXISTS idx_driver_users_entity
    ON driver_users (entity_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_driver_users_status
    ON driver_users (user_status_code, is_deleted);
CREATE INDEX IF NOT EXISTS idx_driver_users_driver
    ON driver_users (driver_code, is_deleted);
CREATE INDEX IF NOT EXISTS idx_driver_users_locked
    ON driver_users (is_locked, is_deleted);

-- -----------------------------------------------------------------------------
-- 16. entity_users
--     Business user profile attached to one entity only.
--     UNIQUE(user_id), UNIQUE(user_email)
--     FK → entities, driver_users, roles, driver_types_master, user_status_master
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS entity_users (
    entity_user_pk              INTEGER     NOT NULL,
    entity_id                   TEXT        NOT NULL,
    user_id                     TEXT        NOT NULL,
    user_email                  TEXT        NOT NULL,
    first_name                  TEXT        NOT NULL,
    last_name                   TEXT,
    mobile_number               TEXT,
    role_code                   TEXT        NOT NULL,
    driver_code                 TEXT        NOT NULL,
    user_status_code            TEXT        NOT NULL,
    login_enabled               INTEGER     NOT NULL DEFAULT 1
                                    CHECK (login_enabled IN (0, 1)),
    effective_from              DATE,
    effective_to                DATE,
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_entity_users PRIMARY KEY (entity_user_pk AUTOINCREMENT),
    CONSTRAINT uq_entity_users_user_id UNIQUE (user_id),
    CONSTRAINT uq_entity_users_email UNIQUE (user_email),
    CONSTRAINT fk_entity_users_entity FOREIGN KEY (entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_entity_users_driver_user FOREIGN KEY (user_id)
        REFERENCES driver_users (user_id),
    CONSTRAINT fk_entity_users_role FOREIGN KEY (role_code)
        REFERENCES roles (role_code),
    CONSTRAINT fk_entity_users_driver FOREIGN KEY (driver_code)
        REFERENCES driver_types_master (driver_code),
    CONSTRAINT fk_entity_users_status FOREIGN KEY (user_status_code)
        REFERENCES user_status_master (user_status_code)
);

CREATE INDEX IF NOT EXISTS idx_entity_users_entity
    ON entity_users (entity_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_entity_users_role
    ON entity_users (role_code, is_deleted);
CREATE INDEX IF NOT EXISTS idx_entity_users_status
    ON entity_users (user_status_code, is_deleted);

-- =============================================================================
-- GROUP 3 — AUTH SESSION TABLES
-- (from README.md: token-based sessions, idle timeout, password reset)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 17. sessions
--     Token-based session management.
--     Supports: 10-minute idle timeout, duplicate login detection and warning.
--     FK → driver_users, entities
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sessions (
    session_pk                  INTEGER     NOT NULL,
    session_id                  TEXT        NOT NULL,
    token                       TEXT        NOT NULL,
    user_id                     TEXT        NOT NULL,
    entity_id                   TEXT        NOT NULL,
    role_code                   TEXT        NOT NULL,
    driver_code                 TEXT        NOT NULL,
    ip_address                  TEXT,
    user_agent                  TEXT,
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    last_active_at              DATETIME    NOT NULL DEFAULT (datetime('now')),
    expires_at                  DATETIME    NOT NULL,
    is_active                   INTEGER     NOT NULL DEFAULT 1
                                    CHECK (is_active IN (0, 1)),
    logged_out_at               DATETIME,
    -- reason: LOGOUT | IDLE_TIMEOUT | DUPLICATE_LOGIN | ADMIN_REVOKE
    logged_out_reason           TEXT,
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_sessions PRIMARY KEY (session_pk AUTOINCREMENT),
    CONSTRAINT uq_sessions_session_id UNIQUE (session_id),
    CONSTRAINT uq_sessions_token UNIQUE (token),
    CONSTRAINT fk_sessions_user FOREIGN KEY (user_id)
        REFERENCES driver_users (user_id),
    CONSTRAINT fk_sessions_entity FOREIGN KEY (entity_id)
        REFERENCES entities (entity_id)
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_active
    ON sessions (user_id, is_active, is_deleted);
CREATE INDEX IF NOT EXISTS idx_sessions_token
    ON sessions (token, is_active);
CREATE INDEX IF NOT EXISTS idx_sessions_last_active
    ON sessions (last_active_at, is_active);

-- -----------------------------------------------------------------------------
-- 18. password_reset_tokens
--     Single-use tokens for email-based forgot/reset password flow.
--     FK → driver_users
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    reset_token_pk              INTEGER     NOT NULL,
    token                       TEXT        NOT NULL,
    user_id                     TEXT        NOT NULL,
    user_email                  TEXT        NOT NULL,
    requested_at                DATETIME    NOT NULL DEFAULT (datetime('now')),
    expires_at                  DATETIME    NOT NULL,
    used_at                     DATETIME,
    is_used                     INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_used IN (0, 1)),
    ip_address                  TEXT,
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_password_reset_tokens PRIMARY KEY (reset_token_pk AUTOINCREMENT),
    CONSTRAINT uq_password_reset_tokens_token UNIQUE (token),
    CONSTRAINT fk_password_reset_tokens_user FOREIGN KEY (user_id)
        REFERENCES driver_users (user_id)
);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user
    ON password_reset_tokens (user_id, is_used, is_deleted);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires
    ON password_reset_tokens (expires_at, is_used);

-- =============================================================================
-- GROUP 4 — ENTITY RELATIONSHIP & PRODUCT TABLES
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 19. entity_hierarchy
--     Parent-child mapping between entities.
--     UNIQUE(parent_entity_id, child_entity_id, relationship_type_code)
--     CHECK parent_entity_id <> child_entity_id
--     FK → entities (×2), relationship_types_master
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS entity_hierarchy (
    entity_hierarchy_pk         INTEGER     NOT NULL,
    parent_entity_id            TEXT        NOT NULL,
    child_entity_id             TEXT        NOT NULL,
    relationship_type_code      TEXT        NOT NULL,
    relationship_description    TEXT,
    effective_from              DATE,
    effective_to                DATE,
    status                      TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_entity_hierarchy PRIMARY KEY (entity_hierarchy_pk AUTOINCREMENT),
    CONSTRAINT uq_entity_hierarchy UNIQUE (parent_entity_id, child_entity_id, relationship_type_code),
    CONSTRAINT chk_entity_hierarchy_no_self_ref CHECK (parent_entity_id <> child_entity_id),
    CONSTRAINT fk_entity_hierarchy_parent FOREIGN KEY (parent_entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_entity_hierarchy_child FOREIGN KEY (child_entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_entity_hierarchy_rel_type FOREIGN KEY (relationship_type_code)
        REFERENCES relationship_types_master (relationship_type_code)
);

CREATE INDEX IF NOT EXISTS idx_entity_hierarchy_parent
    ON entity_hierarchy (parent_entity_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_entity_hierarchy_child
    ON entity_hierarchy (child_entity_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_entity_hierarchy_rel_type
    ON entity_hierarchy (relationship_type_code, is_deleted);

-- -----------------------------------------------------------------------------
-- 20. entity_bank_accounts
--     Bank account setup for each entity.
--     account_number_encrypted stored as BLOB; last 4 digits kept for display.
--     iban_encrypted stored as BLOB.
--     FK → entities (×2 — owning entity + bank entity), currencies_master
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS entity_bank_accounts (
    entity_bank_account_pk      INTEGER     NOT NULL,
    entity_id                   TEXT        NOT NULL,
    bank_entity_id              TEXT        NOT NULL,
    account_name                TEXT        NOT NULL,
    account_number_encrypted    BLOB        NOT NULL,
    account_number_last4        TEXT,
    iban_encrypted              BLOB,
    swift_bic                   TEXT,
    bank_branch_name            TEXT,
    bank_branch_code            TEXT,
    currency_code               TEXT        NOT NULL,
    account_type                TEXT,
    is_primary                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_primary IN (0, 1)),
    active_from                 DATE,
    active_to                   DATE,
    status                      TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_entity_bank_accounts PRIMARY KEY (entity_bank_account_pk AUTOINCREMENT),
    -- Application-level duplicate check also required due to encrypted field
    CONSTRAINT uq_entity_bank_accounts UNIQUE (entity_id, bank_entity_id, account_number_last4, currency_code, status),
    CONSTRAINT fk_entity_bank_accounts_entity FOREIGN KEY (entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_entity_bank_accounts_bank FOREIGN KEY (bank_entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_entity_bank_accounts_currency FOREIGN KEY (currency_code)
        REFERENCES currencies_master (currency_code)
);

CREATE INDEX IF NOT EXISTS idx_entity_bank_accounts_entity
    ON entity_bank_accounts (entity_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_entity_bank_accounts_bank
    ON entity_bank_accounts (bank_entity_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_entity_bank_accounts_primary
    ON entity_bank_accounts (entity_id, is_primary, is_deleted);

-- -----------------------------------------------------------------------------
-- 21. ecosystem_mapping
--     Maps a client entity to one or more counterparty entities.
--     UNIQUE(client_entity_id, counterparty_entity_id, ecosystem_type)
--     CHECK client <> counterparty
--     FK → entities (×2)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ecosystem_mapping (
    ecosystem_mapping_pk        INTEGER     NOT NULL,
    client_entity_id            TEXT        NOT NULL,
    counterparty_entity_id      TEXT        NOT NULL,
    ecosystem_type              TEXT        NOT NULL,
    relationship_status         TEXT        NOT NULL DEFAULT 'ACTIVE',
    effective_from              DATE,
    effective_to                DATE,
    remarks                     TEXT,
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_ecosystem_mapping PRIMARY KEY (ecosystem_mapping_pk AUTOINCREMENT),
    CONSTRAINT uq_ecosystem_mapping UNIQUE (client_entity_id, counterparty_entity_id, ecosystem_type),
    CONSTRAINT chk_ecosystem_mapping_no_self_ref CHECK (client_entity_id <> counterparty_entity_id),
    CONSTRAINT fk_ecosystem_mapping_client FOREIGN KEY (client_entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_ecosystem_mapping_counterparty FOREIGN KEY (counterparty_entity_id)
        REFERENCES entities (entity_id)
);

CREATE INDEX IF NOT EXISTS idx_ecosystem_mapping_client
    ON ecosystem_mapping (client_entity_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_ecosystem_mapping_counterparty
    ON ecosystem_mapping (counterparty_entity_id, is_deleted);

-- -----------------------------------------------------------------------------
-- 22. entity_products
--     Products enabled for an entity.
--     UNIQUE(entity_id, product_id)
--     FK → entities, products
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS entity_products (
    entity_product_pk           INTEGER     NOT NULL,
    entity_id                   TEXT        NOT NULL,
    product_id                  TEXT        NOT NULL,
    start_date                  DATE,
    end_date                    DATE,
    status                      TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_entity_products PRIMARY KEY (entity_product_pk AUTOINCREMENT),
    CONSTRAINT uq_entity_products UNIQUE (entity_id, product_id),
    CONSTRAINT fk_entity_products_entity FOREIGN KEY (entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_entity_products_product FOREIGN KEY (product_id)
        REFERENCES products (product_id)
);

CREATE INDEX IF NOT EXISTS idx_entity_products_entity
    ON entity_products (entity_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_entity_products_product
    ON entity_products (product_id, is_deleted);

-- =============================================================================
-- GROUP 5 — TRANSITION STATE RULE TABLES
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 23. user_transition_state
--     Allowed user status transitions (per entity+user).
--     UNIQUE(entity_id, user_id, current_user_status_code, next_user_status_code)
--     FK → entities, driver_users, user_status_master (×2), action_codes_master, roles
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_transition_state (
    user_transition_pk          INTEGER     NOT NULL,
    entity_id                   TEXT        NOT NULL,
    user_id                     TEXT        NOT NULL,
    current_user_status_code    TEXT        NOT NULL,
    next_user_status_code       TEXT        NOT NULL,
    action_code                 TEXT,
    action_name                 TEXT,
    role_code                   TEXT,
    is_auto_transition          INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_auto_transition IN (0, 1)),
    status                      TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_user_transition_state PRIMARY KEY (user_transition_pk AUTOINCREMENT),
    CONSTRAINT uq_user_transition_state UNIQUE (entity_id, user_id, current_user_status_code, next_user_status_code),
    CONSTRAINT fk_user_transition_entity FOREIGN KEY (entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_user_transition_user FOREIGN KEY (user_id)
        REFERENCES driver_users (user_id),
    CONSTRAINT fk_user_transition_current_status FOREIGN KEY (current_user_status_code)
        REFERENCES user_status_master (user_status_code),
    CONSTRAINT fk_user_transition_next_status FOREIGN KEY (next_user_status_code)
        REFERENCES user_status_master (user_status_code),
    CONSTRAINT fk_user_transition_action FOREIGN KEY (action_code)
        REFERENCES action_codes_master (action_code),
    CONSTRAINT fk_user_transition_role FOREIGN KEY (role_code)
        REFERENCES roles (role_code)
);

CREATE INDEX IF NOT EXISTS idx_user_transition_entity_user
    ON user_transition_state (entity_id, user_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_user_transition_current
    ON user_transition_state (current_user_status_code, is_deleted);

-- -----------------------------------------------------------------------------
-- 24. instrument_transition_state
--     Allowed workflow transitions for invoices/credit notes (per entity+product).
--     UNIQUE(entity_id, product_id, current_instrument_status_code, next_instrument_status_code)
--     FK → entities, products, instrument_status_master (×2), action_codes_master, roles
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS instrument_transition_state (
    instrument_transition_pk            INTEGER     NOT NULL,
    entity_id                           TEXT        NOT NULL,
    product_id                          TEXT        NOT NULL,
    current_instrument_status_code      TEXT        NOT NULL,
    next_instrument_status_code         TEXT        NOT NULL,
    action_code                         TEXT,
    action_name                         TEXT,
    role_code                           TEXT,
    is_auto_transition                  INTEGER     NOT NULL DEFAULT 0
                                            CHECK (is_auto_transition IN (0, 1)),
    status                              TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                          DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id                  TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                          DATETIME,
    updated_by_user_id                  TEXT,
    deleted_at                          DATETIME,
    deleted_by_user_id                  TEXT,
    is_deleted                          INTEGER     NOT NULL DEFAULT 0
                                            CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_instrument_transition_state PRIMARY KEY (instrument_transition_pk AUTOINCREMENT),
    CONSTRAINT uq_instrument_transition_state UNIQUE (entity_id, product_id, current_instrument_status_code, next_instrument_status_code),
    CONSTRAINT fk_instrument_transition_entity FOREIGN KEY (entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_instrument_transition_product FOREIGN KEY (product_id)
        REFERENCES products (product_id),
    CONSTRAINT fk_instrument_transition_current_status FOREIGN KEY (current_instrument_status_code)
        REFERENCES instrument_status_master (instrument_status_code),
    CONSTRAINT fk_instrument_transition_next_status FOREIGN KEY (next_instrument_status_code)
        REFERENCES instrument_status_master (instrument_status_code),
    CONSTRAINT fk_instrument_transition_action FOREIGN KEY (action_code)
        REFERENCES action_codes_master (action_code),
    CONSTRAINT fk_instrument_transition_role FOREIGN KEY (role_code)
        REFERENCES roles (role_code)
);

CREATE INDEX IF NOT EXISTS idx_instrument_transition_entity_product
    ON instrument_transition_state (entity_id, product_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_instrument_transition_current
    ON instrument_transition_state (current_instrument_status_code, is_deleted);

-- -----------------------------------------------------------------------------
-- 25. program_transition_state
--     Allowed workflow transitions for programs (per entity+product).
--     UNIQUE(entity_id, product_id, current_program_status_code, next_program_status_code)
--     FK → entities, products, program_status_master (×2), action_codes_master, roles
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS program_transition_state (
    program_transition_pk               INTEGER     NOT NULL,
    entity_id                           TEXT        NOT NULL,
    product_id                          TEXT        NOT NULL,
    current_program_status_code         TEXT        NOT NULL,
    next_program_status_code            TEXT        NOT NULL,
    action_code                         TEXT,
    action_name                         TEXT,
    role_code                           TEXT,
    is_auto_transition                  INTEGER     NOT NULL DEFAULT 0
                                            CHECK (is_auto_transition IN (0, 1)),
    status                              TEXT        NOT NULL DEFAULT 'ACTIVE',
    created_at                          DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id                  TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                          DATETIME,
    updated_by_user_id                  TEXT,
    deleted_at                          DATETIME,
    deleted_by_user_id                  TEXT,
    is_deleted                          INTEGER     NOT NULL DEFAULT 0
                                            CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_program_transition_state PRIMARY KEY (program_transition_pk AUTOINCREMENT),
    CONSTRAINT uq_program_transition_state UNIQUE (entity_id, product_id, current_program_status_code, next_program_status_code),
    CONSTRAINT fk_program_transition_entity FOREIGN KEY (entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_program_transition_product FOREIGN KEY (product_id)
        REFERENCES products (product_id),
    CONSTRAINT fk_program_transition_current_status FOREIGN KEY (current_program_status_code)
        REFERENCES program_status_master (program_status_code),
    CONSTRAINT fk_program_transition_next_status FOREIGN KEY (next_program_status_code)
        REFERENCES program_status_master (program_status_code),
    CONSTRAINT fk_program_transition_action FOREIGN KEY (action_code)
        REFERENCES action_codes_master (action_code),
    CONSTRAINT fk_program_transition_role FOREIGN KEY (role_code)
        REFERENCES roles (role_code)
);

CREATE INDEX IF NOT EXISTS idx_program_transition_entity_product
    ON program_transition_state (entity_id, product_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_program_transition_current
    ON program_transition_state (current_program_status_code, is_deleted);

-- =============================================================================
-- GROUP 6 — INSTRUMENT & PROGRAM TABLES
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 26. instruments
--     Invoices and credit notes used for financing programs.
--     SAP-inspired field set (BKPF/BSEG concepts: BUKRS, GJAHR, BELNR, BLART,
--     BUDAT, BLDAT, ZFBDT, ZUONR, XBLNR).
--     UNIQUE(entity_id, source_document_number, fiscal_year, company_code, instrument_type)
--     FK → entities (×4), entity_bank_accounts, products,
--          instrument_status_master, currencies_master
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS instruments (
    instrument_id               TEXT        NOT NULL,
    instrument_type             TEXT        NOT NULL
                                    CHECK (instrument_type IN ('INVOICE', 'CREDIT_NOTE')),
    source_system               TEXT,
    source_document_number      TEXT        NOT NULL,
    source_document_line_number INTEGER,
    source_reference_number     TEXT,
    entity_id                   TEXT        NOT NULL,
    counterparty_entity_id      TEXT        NOT NULL,
    bill_to_entity_id           TEXT,
    ship_to_entity_id           TEXT,
    -- SAP fields
    company_code                TEXT,
    fiscal_year                 INTEGER,
    accounting_document_number  TEXT,
    document_type               TEXT,
    posting_date                DATE,
    document_date               DATE,
    baseline_date               DATE,
    due_date                    DATE        NOT NULL,
    payment_terms               TEXT,
    currency_code               TEXT        NOT NULL,
    document_currency_amount    NUMERIC     NOT NULL,
    local_currency_amount       NUMERIC,
    tax_amount                  NUMERIC,
    discount_amount             NUMERIC,
    financed_amount             NUMERIC     NOT NULL DEFAULT 0,
    outstanding_amount          NUMERIC     NOT NULL,
    debit_credit_indicator      TEXT,
    assignment_reference        TEXT,
    item_text                   TEXT,
    purchase_order_number       TEXT,
    purchase_order_item         TEXT,
    goods_receipt_number        TEXT,
    invoice_reference_number    TEXT,
    payment_block_code          TEXT,
    clearing_document_number    TEXT,
    clearing_date               DATE,
    house_bank                  TEXT,
    bank_account_id             INTEGER,
    product_id                  TEXT,
    instrument_status_code      TEXT        NOT NULL,
    is_finance_eligible         INTEGER     NOT NULL DEFAULT 1
                                    CHECK (is_finance_eligible IN (0, 1)),
    submission_date             DATE,
    approved_date               DATE,
    financed_date               DATE,
    settled_date                DATE,
    remarks                     TEXT,
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_instruments PRIMARY KEY (instrument_id),
    CONSTRAINT uq_instruments UNIQUE (entity_id, source_document_number, fiscal_year, company_code, instrument_type),
    CONSTRAINT fk_instruments_entity FOREIGN KEY (entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_instruments_counterparty FOREIGN KEY (counterparty_entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_instruments_bill_to FOREIGN KEY (bill_to_entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_instruments_ship_to FOREIGN KEY (ship_to_entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_instruments_bank_account FOREIGN KEY (bank_account_id)
        REFERENCES entity_bank_accounts (entity_bank_account_pk),
    CONSTRAINT fk_instruments_product FOREIGN KEY (product_id)
        REFERENCES products (product_id),
    CONSTRAINT fk_instruments_status FOREIGN KEY (instrument_status_code)
        REFERENCES instrument_status_master (instrument_status_code),
    CONSTRAINT fk_instruments_currency FOREIGN KEY (currency_code)
        REFERENCES currencies_master (currency_code)
);

CREATE INDEX IF NOT EXISTS idx_instruments_entity
    ON instruments (entity_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_instruments_counterparty
    ON instruments (counterparty_entity_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_instruments_status
    ON instruments (instrument_status_code, is_deleted);
CREATE INDEX IF NOT EXISTS idx_instruments_product
    ON instruments (product_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_instruments_due_date
    ON instruments (due_date, is_deleted);
CREATE INDEX IF NOT EXISTS idx_instruments_finance_eligible
    ON instruments (is_finance_eligible, instrument_status_code, is_deleted);
CREATE INDEX IF NOT EXISTS idx_instruments_source_doc
    ON instruments (source_document_number, entity_id);

-- -----------------------------------------------------------------------------
-- 27. programs
--     Program records linked to underlying instruments.
--     program_id is GLOBALLY UNIQUE across the platform.
--     FK → entities (×3 — client, counterparty, bank), products,
--          instruments, currencies_master, program_status_master
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS programs (
    program_pk                  INTEGER     NOT NULL,
    program_id                  TEXT        NOT NULL,
    entity_id                   TEXT        NOT NULL,
    counterparty_entity_id      TEXT        NOT NULL,
    product_id                  TEXT        NOT NULL,
    instrument_id               TEXT        NOT NULL,
    currency_code               TEXT        NOT NULL,
    submission_date             DATE,
    due_date                    DATE,
    amount                      NUMERIC     NOT NULL,
    bank_entity_id              TEXT        NOT NULL,
    program_status_code         TEXT        NOT NULL,
    ack1_received_at            DATETIME,
    ack2_received_at            DATETIME,
    ack3_received_at            DATETIME,
    financed_at                 DATETIME,
    settled_at                  DATETIME,
    remarks                     TEXT,
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_programs PRIMARY KEY (program_pk AUTOINCREMENT),
    CONSTRAINT uq_programs_program_id UNIQUE (program_id),
    CONSTRAINT fk_programs_entity FOREIGN KEY (entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_programs_counterparty FOREIGN KEY (counterparty_entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_programs_bank FOREIGN KEY (bank_entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_programs_product FOREIGN KEY (product_id)
        REFERENCES products (product_id),
    CONSTRAINT fk_programs_instrument FOREIGN KEY (instrument_id)
        REFERENCES instruments (instrument_id),
    CONSTRAINT fk_programs_currency FOREIGN KEY (currency_code)
        REFERENCES currencies_master (currency_code),
    CONSTRAINT fk_programs_status FOREIGN KEY (program_status_code)
        REFERENCES program_status_master (program_status_code)
);

CREATE INDEX IF NOT EXISTS idx_programs_entity
    ON programs (entity_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_programs_counterparty
    ON programs (counterparty_entity_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_programs_bank
    ON programs (bank_entity_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_programs_instrument
    ON programs (instrument_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_programs_status
    ON programs (program_status_code, is_deleted);
CREATE INDEX IF NOT EXISTS idx_programs_product
    ON programs (product_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_programs_due_date
    ON programs (due_date, is_deleted);

-- =============================================================================
-- GROUP 7 — STATUS HISTORY TABLES (immutable audit trail)
-- Soft-deleted rows are RETAINED for audit and history reporting.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 28. user_status_history
--     Actual history of user state changes.
--     FK → entities, driver_users (×2), user_status_master (×2), action_codes_master
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_status_history (
    user_status_history_pk      INTEGER     NOT NULL,
    entity_id                   TEXT        NOT NULL,
    user_id                     TEXT        NOT NULL,
    from_user_status_code       TEXT,
    to_user_status_code         TEXT        NOT NULL,
    action_code                 TEXT,
    action_name                 TEXT,
    action_taken_by_user_id     TEXT        NOT NULL,
    action_taken_at             DATETIME    NOT NULL,
    remarks                     TEXT,
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_user_status_history PRIMARY KEY (user_status_history_pk AUTOINCREMENT),
    CONSTRAINT fk_user_status_history_entity FOREIGN KEY (entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_user_status_history_user FOREIGN KEY (user_id)
        REFERENCES driver_users (user_id),
    CONSTRAINT fk_user_status_history_actor FOREIGN KEY (action_taken_by_user_id)
        REFERENCES driver_users (user_id),
    CONSTRAINT fk_user_status_history_from_status FOREIGN KEY (from_user_status_code)
        REFERENCES user_status_master (user_status_code),
    CONSTRAINT fk_user_status_history_to_status FOREIGN KEY (to_user_status_code)
        REFERENCES user_status_master (user_status_code),
    CONSTRAINT fk_user_status_history_action FOREIGN KEY (action_code)
        REFERENCES action_codes_master (action_code)
);

CREATE INDEX IF NOT EXISTS idx_user_status_history_user
    ON user_status_history (user_id, action_taken_at);
CREATE INDEX IF NOT EXISTS idx_user_status_history_entity
    ON user_status_history (entity_id, action_taken_at);

-- -----------------------------------------------------------------------------
-- 29. instrument_status_history
--     Actual history of invoice/credit note state changes.
--     FK → instruments, instrument_status_master (×2), action_codes_master, driver_users
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS instrument_status_history (
    instrument_status_history_pk        INTEGER     NOT NULL,
    instrument_id                       TEXT        NOT NULL,
    from_instrument_status_code         TEXT,
    to_instrument_status_code           TEXT        NOT NULL,
    action_code                         TEXT,
    action_name                         TEXT,
    action_taken_by_user_id             TEXT        NOT NULL,
    action_taken_at                     DATETIME    NOT NULL,
    remarks                             TEXT,
    created_at                          DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id                  TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                          DATETIME,
    updated_by_user_id                  TEXT,
    deleted_at                          DATETIME,
    deleted_by_user_id                  TEXT,
    is_deleted                          INTEGER     NOT NULL DEFAULT 0
                                            CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_instrument_status_history PRIMARY KEY (instrument_status_history_pk AUTOINCREMENT),
    CONSTRAINT fk_instrument_status_history_instrument FOREIGN KEY (instrument_id)
        REFERENCES instruments (instrument_id),
    CONSTRAINT fk_instrument_status_history_from_status FOREIGN KEY (from_instrument_status_code)
        REFERENCES instrument_status_master (instrument_status_code),
    CONSTRAINT fk_instrument_status_history_to_status FOREIGN KEY (to_instrument_status_code)
        REFERENCES instrument_status_master (instrument_status_code),
    CONSTRAINT fk_instrument_status_history_action FOREIGN KEY (action_code)
        REFERENCES action_codes_master (action_code),
    CONSTRAINT fk_instrument_status_history_actor FOREIGN KEY (action_taken_by_user_id)
        REFERENCES driver_users (user_id)
);

CREATE INDEX IF NOT EXISTS idx_instrument_status_history_instrument
    ON instrument_status_history (instrument_id, action_taken_at);
CREATE INDEX IF NOT EXISTS idx_instrument_status_history_to_status
    ON instrument_status_history (to_instrument_status_code, action_taken_at);

-- -----------------------------------------------------------------------------
-- 30. program_status_history
--     Actual history of program state changes.
--     Retains both program_pk and program_id for reporting convenience.
--     FK → programs (pk + id), entities, program_status_master (×2),
--          action_codes_master, driver_users
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS program_status_history (
    program_status_history_pk   INTEGER     NOT NULL,
    program_pk                  INTEGER     NOT NULL,
    program_id                  TEXT        NOT NULL,
    entity_id                   TEXT        NOT NULL,
    from_program_status_code    TEXT,
    to_program_status_code      TEXT        NOT NULL,
    action_code                 TEXT,
    action_name                 TEXT,
    action_taken_by_user_id     TEXT        NOT NULL,
    action_taken_at             DATETIME    NOT NULL,
    remarks                     TEXT,
    created_at                  DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id          TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at                  DATETIME,
    updated_by_user_id          TEXT,
    deleted_at                  DATETIME,
    deleted_by_user_id          TEXT,
    is_deleted                  INTEGER     NOT NULL DEFAULT 0
                                    CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_program_status_history PRIMARY KEY (program_status_history_pk AUTOINCREMENT),
    CONSTRAINT fk_program_status_history_program_pk FOREIGN KEY (program_pk)
        REFERENCES programs (program_pk),
    CONSTRAINT fk_program_status_history_program_id FOREIGN KEY (program_id)
        REFERENCES programs (program_id),
    CONSTRAINT fk_program_status_history_entity FOREIGN KEY (entity_id)
        REFERENCES entities (entity_id),
    CONSTRAINT fk_program_status_history_from_status FOREIGN KEY (from_program_status_code)
        REFERENCES program_status_master (program_status_code),
    CONSTRAINT fk_program_status_history_to_status FOREIGN KEY (to_program_status_code)
        REFERENCES program_status_master (program_status_code),
    CONSTRAINT fk_program_status_history_action FOREIGN KEY (action_code)
        REFERENCES action_codes_master (action_code),
    CONSTRAINT fk_program_status_history_actor FOREIGN KEY (action_taken_by_user_id)
        REFERENCES driver_users (user_id)
);

CREATE INDEX IF NOT EXISTS idx_program_status_history_program
    ON program_status_history (program_id, action_taken_at);
CREATE INDEX IF NOT EXISTS idx_program_status_history_entity
    ON program_status_history (entity_id, action_taken_at);
CREATE INDEX IF NOT EXISTS idx_program_status_history_to_status
    ON program_status_history (to_program_status_code, action_taken_at);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================

CREATE TABLE IF NOT EXISTS notifications (
    notification_id       TEXT        NOT NULL,
    user_id               TEXT        NOT NULL,
    entity_id             TEXT,
    message               TEXT        NOT NULL,
    data                  TEXT,
    is_read               INTEGER     NOT NULL DEFAULT 0
                              CHECK (is_read IN (0, 1)),
    created_at            DATETIME    NOT NULL DEFAULT (datetime('now')),
    created_by_user_id    TEXT        NOT NULL DEFAULT 'SYSTEM',
    updated_at            DATETIME,
    updated_by_user_id    TEXT,
    deleted_at            DATETIME,
    deleted_by_user_id    TEXT,
    is_deleted            INTEGER     NOT NULL DEFAULT 0
                              CHECK (is_deleted IN (0, 1)),
    CONSTRAINT pk_notifications PRIMARY KEY (notification_id),
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id)
        REFERENCES driver_users (user_id),
    CONSTRAINT fk_notifications_entity FOREIGN KEY (entity_id)
        REFERENCES entities (entity_id)
);

CREATE INDEX IF NOT EXISTS idx_notifications_user
    ON notifications (user_id, is_deleted, created_at);

-- =============================================================================
-- END OF SCHEMA
-- Total tables: 31
-- Total indexes: 58
-- =============================================================================
