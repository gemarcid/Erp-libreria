-- =====================================================================
-- MIGRACIÓN: Módulo de Inventario (Ampliación de MOVIMIENTO_STOCK)
-- Soporta motivos de auditoría detallados (VARCHAR 255) y tipos operativos
-- =====================================================================

SET @dbname = DATABASE();

-- 1. Ampliar longitud de columna motivo a VARCHAR(255) y tipo_movimiento a VARCHAR(30)
SET @ddl_motivo = 'ALTER TABLE MOVIMIENTO_STOCK MODIFY COLUMN motivo VARCHAR(255) NOT NULL, MODIFY COLUMN tipo_movimiento VARCHAR(30) NOT NULL';
PREPARE stmt FROM @ddl_motivo; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 2. Actualizar CHECK constraint chk_movstock_tipo si existe
SET @tiene_check_mov = EXISTS (
    SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'MOVIMIENTO_STOCK'
        AND CONSTRAINT_NAME = 'chk_movstock_tipo' AND CONSTRAINT_TYPE = 'CHECK'
);

SET @ddl_check = IF(@tiene_check_mov,
    'ALTER TABLE MOVIMIENTO_STOCK DROP CHECK chk_movstock_tipo, ADD CONSTRAINT chk_movstock_tipo CHECK (tipo_movimiento IN (''entrada'',''salida'',''ajuste'',''transferencia'',''merma'',''devolucion'',''ENTRADA'',''SALIDA'',''AJUSTE'',''TRANSFERENCIA'',''MERMA'',''DEVOLUCION''))',
    'ALTER TABLE MOVIMIENTO_STOCK ADD CONSTRAINT chk_movstock_tipo CHECK (tipo_movimiento IN (''entrada'',''salida'',''ajuste'',''transferencia'',''merma'',''devolucion'',''ENTRADA'',''SALIDA'',''AJUSTE'',''TRANSFERENCIA'',''MERMA'',''DEVOLUCION''))'
);
PREPARE stmt FROM @ddl_check; EXECUTE stmt; DEALLOCATE PREPARE stmt;
