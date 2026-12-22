-- School isolation and the coin rules are enforced by Postgres, not only by
-- application code. The app connects as jajanin_app (no BYPASSRLS) and sets
-- app.school_id, app.user_id, app.role and, for booth staff, app.booth_id
-- per transaction. Without a school, every table reads as empty.

CREATE ROLE jajanin_app NOLOGIN NOSUPERUSER NOBYPASSRLS;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO jajanin_app;
--> statement-breakpoint
CREATE FUNCTION app_school_id() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('app.school_id', true), '')::uuid
$$;
--> statement-breakpoint
CREATE FUNCTION app_user_id() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('app.user_id', true), '')::uuid
$$;
--> statement-breakpoint
CREATE FUNCTION app_booth_id() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('app.booth_id', true), '')::uuid
$$;
--> statement-breakpoint
CREATE FUNCTION app_role() RETURNS text LANGUAGE sql STABLE AS $$
  SELECT coalesce(nullif(current_setting('app.role', true), ''), 'buyer')
$$;
--> statement-breakpoint
DO $$
DECLARE
  t text;
  school_tables text[] := ARRAY[
    'users', 'user_roles', 'booths', 'booth_members', 'menu_items', 'break_slots', 'booth_slot_capacities',
    'delivery_points', 'wallets', 'ledger_transactions', 'ledger_entries', 'checkouts', 'orders', 'order_items',
    'order_events', 'driver_applications', 'driver_profiles', 'deliveries', 'topup_requests', 'notifications', 'audit_logs'
  ];
BEGIN
  FOREACH t IN ARRAY school_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO jajanin_app', t);
    EXECUTE format(
      'CREATE POLICY school_isolation ON %I USING (school_id = app_school_id()) WITH CHECK (school_id = app_school_id())', t);
  END LOOP;
END $$;
--> statement-breakpoint
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE schools FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
GRANT SELECT ON schools TO jajanin_app;
--> statement-breakpoint
CREATE POLICY school_self ON schools FOR SELECT USING (id = app_school_id());
--> statement-breakpoint

-- Inside one school, people only see their own money and orders.
-- Admin sees everything in the school; booth staff see their booth; drivers
-- see orders waiting for a driver and the ones they carry.
CREATE FUNCTION is_admin() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT app_role() = 'admin' $$;
--> statement-breakpoint
CREATE FUNCTION my_wallet(w uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM wallets
    WHERE id = w AND school_id = app_school_id()
      AND ((owner_type = 'user' AND owner_id = app_user_id())
        OR (owner_type = 'booth' AND owner_id = app_booth_id() AND app_role() = 'booth_staff'))
  )
$$;
--> statement-breakpoint
CREATE POLICY entries_owner ON ledger_entries AS RESTRICTIVE FOR SELECT USING (is_admin() OR my_wallet(wallet_id));
--> statement-breakpoint
CREATE POLICY transactions_owner ON ledger_transactions AS RESTRICTIVE FOR SELECT
  USING (is_admin() OR EXISTS (SELECT 1 FROM ledger_entries e WHERE e.transaction_id = ledger_transactions.id));
--> statement-breakpoint
CREATE FUNCTION can_see_order(o orders) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT app_role() = 'admin'
      OR o.buyer_id = app_user_id()
      OR (app_role() = 'booth_staff' AND o.booth_id = app_booth_id())
      OR (app_role() = 'driver' AND (o.status = 'awaiting_driver'
          OR EXISTS (SELECT 1 FROM deliveries d WHERE d.order_id = o.id AND d.driver_id = app_user_id())))
$$;
--> statement-breakpoint
CREATE POLICY orders_visible ON orders AS RESTRICTIVE FOR SELECT USING (can_see_order(orders));
--> statement-breakpoint
CREATE POLICY orders_update ON orders AS RESTRICTIVE FOR UPDATE USING (can_see_order(orders));
--> statement-breakpoint
CREATE POLICY orders_insert ON orders AS RESTRICTIVE FOR INSERT WITH CHECK (buyer_id = app_user_id() OR is_admin());
--> statement-breakpoint
CREATE POLICY items_visible ON order_items AS RESTRICTIVE FOR SELECT
  USING (EXISTS (SELECT 1 FROM orders o WHERE o.id = order_items.order_id));
--> statement-breakpoint
CREATE POLICY events_visible ON order_events AS RESTRICTIVE FOR SELECT
  USING (EXISTS (SELECT 1 FROM orders o WHERE o.id = order_events.order_id));
--> statement-breakpoint
CREATE POLICY checkouts_visible ON checkouts AS RESTRICTIVE FOR SELECT USING (is_admin() OR buyer_id = app_user_id());
--> statement-breakpoint
CREATE POLICY deliveries_visible ON deliveries AS RESTRICTIVE FOR SELECT
  USING (is_admin() OR driver_id = app_user_id() OR EXISTS (SELECT 1 FROM orders o WHERE o.id = deliveries.order_id));
--> statement-breakpoint
CREATE POLICY deliveries_write ON deliveries AS RESTRICTIVE FOR UPDATE USING (is_admin() OR driver_id = app_user_id());
--> statement-breakpoint
CREATE POLICY deliveries_claim ON deliveries AS RESTRICTIVE FOR INSERT WITH CHECK (driver_id = app_user_id() AND app_role() = 'driver');
--> statement-breakpoint
CREATE POLICY topups_visible ON topup_requests AS RESTRICTIVE FOR SELECT USING (is_admin() OR user_id = app_user_id());
--> statement-breakpoint
-- Buyers may only mark their own request as paid; approving is for the admin.
CREATE POLICY topups_update ON topup_requests AS RESTRICTIVE FOR UPDATE
  USING (is_admin() OR user_id = app_user_id())
  WITH CHECK (is_admin() OR status IN ('awaiting_payment', 'pending_review'));
--> statement-breakpoint
CREATE POLICY applications_visible ON driver_applications AS RESTRICTIVE FOR SELECT USING (is_admin() OR user_id = app_user_id());
--> statement-breakpoint
CREATE POLICY applications_review ON driver_applications AS RESTRICTIVE FOR UPDATE USING (is_admin());
--> statement-breakpoint
CREATE POLICY audit_admin ON audit_logs AS RESTRICTIVE FOR SELECT USING (is_admin());
--> statement-breakpoint
CREATE POLICY menu_write ON menu_items AS RESTRICTIVE FOR UPDATE
  USING (is_admin() OR (app_role() = 'booth_staff' AND booth_id = app_booth_id()));
--> statement-breakpoint
CREATE POLICY capacity_write ON booth_slot_capacities AS RESTRICTIVE FOR UPDATE
  USING (is_admin() OR (app_role() = 'booth_staff' AND booth_id = app_booth_id()));
--> statement-breakpoint
CREATE POLICY profile_write ON driver_profiles AS RESTRICTIVE FOR UPDATE USING (is_admin() OR user_id = app_user_id());
--> statement-breakpoint

-- History is append-only, for everyone including the admin. A mistake in
-- the ledger is fixed by posting a reversal transaction.
REVOKE UPDATE, DELETE ON ledger_entries, ledger_transactions, order_events, audit_logs FROM jajanin_app;
--> statement-breakpoint
CREATE FUNCTION forbid_rewrite() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Riwayat tidak bisa diubah atau dihapus. Catat koreksi sebagai baris baru.'
    USING ERRCODE = 'restrict_violation';
END $$;
--> statement-breakpoint
CREATE TRIGGER ledger_entries_append_only BEFORE UPDATE OR DELETE ON ledger_entries FOR EACH ROW EXECUTE FUNCTION forbid_rewrite();
--> statement-breakpoint
CREATE TRIGGER ledger_transactions_append_only BEFORE UPDATE OR DELETE ON ledger_transactions FOR EACH ROW EXECUTE FUNCTION forbid_rewrite();
--> statement-breakpoint
CREATE TRIGGER order_events_append_only BEFORE UPDATE OR DELETE ON order_events FOR EACH ROW EXECUTE FUNCTION forbid_rewrite();
--> statement-breakpoint
CREATE TRIGGER audit_logs_append_only BEFORE UPDATE OR DELETE ON audit_logs FOR EACH ROW EXECUTE FUNCTION forbid_rewrite();
--> statement-breakpoint

-- Double-entry: checked at commit, so a posting can be written line by line.
CREATE FUNCTION check_ledger_rules() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  tx_sum bigint;
  w record;
  bal bigint;
BEGIN
  SELECT coalesce(sum(amount_coins), 0) INTO tx_sum FROM ledger_entries WHERE transaction_id = NEW.transaction_id;
  IF tx_sum <> 0 THEN
    RAISE EXCEPTION 'Transaksi koin tidak seimbang (selisih % koin)', tx_sum USING ERRCODE = 'check_violation';
  END IF;
  SELECT owner_type INTO w FROM wallets WHERE id = NEW.wallet_id;
  IF w.owner_type IN ('user', 'booth') THEN
    SELECT coalesce(sum(amount_coins), 0) INTO bal FROM ledger_entries WHERE wallet_id = NEW.wallet_id;
    IF bal < 0 THEN
      RAISE EXCEPTION 'Saldo koin tidak cukup (kurang % koin)', -bal USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER ledger_rules AFTER INSERT ON ledger_entries
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_ledger_rules();
--> statement-breakpoint
ALTER TABLE ledger_entries ADD CONSTRAINT ledger_entries_nonzero CHECK (amount_coins <> 0);
--> statement-breakpoint
ALTER TABLE menu_items ADD CONSTRAINT menu_items_price CHECK (price_coins > 0);
--> statement-breakpoint
ALTER TABLE order_items ADD CONSTRAINT order_items_qty CHECK (qty > 0);
--> statement-breakpoint
ALTER TABLE booth_slot_capacities ADD CONSTRAINT capacity_nonnegative CHECK (max_orders >= 0);
--> statement-breakpoint
ALTER TABLE orders ADD CONSTRAINT orders_delivery_point CHECK ((fulfillment = 'delivery') = (delivery_point_id IS NOT NULL));
--> statement-breakpoint

-- Kitchen capacity: the capacity row is locked so two buyers cannot take the last place.
CREATE FUNCTION check_slot_capacity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  cap integer;
  active integer;
BEGIN
  SELECT max_orders INTO cap FROM booth_slot_capacities
    WHERE booth_id = NEW.booth_id AND break_slot_id = NEW.break_slot_id FOR UPDATE;
  IF cap IS NULL THEN
    RAISE EXCEPTION 'Booth ini tidak menerima pesanan di slot tersebut' USING ERRCODE = 'check_violation';
  END IF;
  SELECT count(*) INTO active FROM orders
    WHERE booth_id = NEW.booth_id AND break_slot_id = NEW.break_slot_id AND service_date = NEW.service_date
      AND status NOT IN ('rejected', 'cancelled', 'expired');
  IF active >= cap THEN
    RAISE EXCEPTION 'Slot ini sudah penuh untuk booth tersebut' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER orders_capacity BEFORE INSERT ON orders FOR EACH ROW EXECUTE FUNCTION check_slot_capacity();
--> statement-breakpoint

-- The order state machine, mirrored from packages/domain/src/orders.ts.
CREATE FUNCTION check_order_transition() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status = OLD.status THEN RETURN NEW; END IF;
  IF (OLD.status, NEW.status) IN (
    ('paid', 'accepted'), ('paid', 'rejected'), ('paid', 'cancelled'), ('paid', 'expired'),
    ('accepted', 'preparing'), ('preparing', 'ready'),
    ('ready', 'awaiting_driver'), ('ready', 'completed'),
    ('awaiting_driver', 'picked_up'), ('picked_up', 'arrived'), ('arrived', 'completed')
  ) THEN
    IF OLD.status = 'ready' AND NEW.status = 'completed' AND NEW.fulfillment <> 'pickup' THEN
      RAISE EXCEPTION 'Pesanan antar selesai lewat driver' USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.status = 'awaiting_driver' AND NEW.fulfillment <> 'delivery' THEN
      RAISE EXCEPTION 'Pesanan ambil sendiri tidak butuh driver' USING ERRCODE = 'check_violation';
    END IF;
    NEW.updated_at := now();
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Status pesanan tidak bisa berpindah dari % ke %', OLD.status, NEW.status USING ERRCODE = 'check_violation';
END $$;
--> statement-breakpoint
CREATE TRIGGER orders_transition BEFORE UPDATE OF status ON orders FOR EACH ROW EXECUTE FUNCTION check_order_transition();
--> statement-breakpoint

-- Derived views. security_invoker makes them obey the caller's RLS.
CREATE VIEW wallet_balances WITH (security_invoker = true) AS
  SELECT w.school_id, w.id AS wallet_id, w.owner_type, w.owner_id, coalesce(sum(e.amount_coins), 0)::int AS balance_coins
  FROM wallets w LEFT JOIN ledger_entries e ON e.wallet_id = w.id
  GROUP BY w.school_id, w.id, w.owner_type, w.owner_id;
--> statement-breakpoint
CREATE VIEW booth_daily_sales WITH (security_invoker = true) AS
  SELECT school_id, booth_id, service_date, count(*)::int AS orders, sum(subtotal_coins)::int AS gross_coins
  FROM orders WHERE status = 'completed'
  GROUP BY school_id, booth_id, service_date;
--> statement-breakpoint
-- Buyers need every booth's load to choose a slot, but not other people's
-- orders. This function runs as its owner and returns only counts for the
-- caller's own school.
CREATE FUNCTION slot_load_on(day date)
RETURNS TABLE (booth_id uuid, break_slot_id uuid, active_orders int, max_orders int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.booth_id, c.break_slot_id,
         (SELECT count(*) FROM orders o
           WHERE o.booth_id = c.booth_id AND o.break_slot_id = c.break_slot_id AND o.service_date = day
             AND o.status NOT IN ('rejected', 'cancelled', 'expired'))::int,
         c.max_orders
  FROM booth_slot_capacities c
  WHERE c.school_id = app_school_id()
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION slot_load_on(date) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION slot_load_on(date) TO jajanin_app;
--> statement-breakpoint
GRANT SELECT ON wallet_balances, booth_daily_sales TO jajanin_app;
